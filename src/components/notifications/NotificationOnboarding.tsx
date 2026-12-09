'use client';

import { useEffect, useRef, useState } from 'react';
import { useRegionScope } from '@/lib/region-scope';
import { isNotificationWrapperBuild, loadNativeNotifications } from '@/lib/native-wrapper/native-notifications';
import { hasStoredPrefs, markAsked, wasAsked, writeOnboarding } from '@/lib/notifications/preferences';
import { useNotificationPrefs } from '@/lib/notifications/prefs-store';
import { grantedPrefs, needsOsPrompt, ONBOARDING_LINE, shouldOnboard } from '@/lib/notifications/onboarding';

/**
 * THE ONE PLACE THE OS PERMISSION IS ASKED FOR AFTER A FIND (the other is the Settings switch).
 *
 * When the FIRST discovery celebration closes - the `pd-cel-dialog` is a modal that only opens for a find that was
 * awarded - show one line saying what reminders include and request the native iOS permission straight away. No
 * confirmation step in front of it. Granted: switch reminders on with the default gameplay categories. Denied: record it and
 * never ask again. Spent once per account scope, before the prompt is shown, so a double close or a crash cannot ask twice.
 * See `lib/notifications/onboarding.ts` for the rules. Renders nothing outside the iOS wrapper build.
 */
export function NotificationOnboarding() {
  if (!isNotificationWrapperBuild()) return null;
  return <Onboarding />;
}

const LINE_MS = 9000;

function Onboarding() {
  const scope = useRegionScope();
  const { update } = useNotificationPrefs(scope);
  const [line, setLine] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    const run = async () => {
      if (busy.current) return;
      busy.current = true;
      try {
        const native = await loadNativeNotifications();
        if (!native) return;
        const permission = await native.permission();
        if (!shouldOnboard({ asked: wasAsked(scope), hasStoredPrefs: hasStoredPrefs(scope), permission })) return;
        markAsked(scope); // once only: spent before the prompt, whatever the answer
        let result = permission;
        if (needsOsPrompt(permission)) {
          setLine(true);
          result = await native.request();
        }
        writeOnboarding(scope, result, new Date());
        if (result === 'granted') update((current) => grantedPrefs(current));
      } finally {
        busy.current = false;
      }
    };
    // `close` does not bubble, so listen in the capture phase.
    const onClose = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLDialogElement && target.classList.contains('pd-cel-dialog')) void run();
    };
    document.addEventListener('close', onClose, true);
    return () => document.removeEventListener('close', onClose, true);
  }, [scope, update]);

  useEffect(() => {
    if (!line) return;
    const t = window.setTimeout(() => setLine(false), LINE_MS);
    return () => window.clearTimeout(t);
  }, [line]);

  if (!line) return null;
  return (
    <p
      role="status"
      data-notification-onboarding
      className="pd-tile fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md rounded-xl bg-plum-800 p-3 text-sm text-violet-100"
    >
      {ONBOARDING_LINE}
    </p>
  );
}
