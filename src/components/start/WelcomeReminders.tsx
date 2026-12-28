'use client';

import { useRef, useState } from 'react';
import { loadNativeNotifications } from '@/lib/native-wrapper/native-notifications';
import { hasStoredPrefs, markAsked, readUserOff, wasAsked, writeOnboarding, writeUserOff } from '@/lib/notifications/preferences';
import { grantedPrefs, needsOsPrompt, shouldOnboard } from '@/lib/notifications/onboarding';
import { useNotificationPrefs } from '@/lib/notifications/prefs-store';
import { useRegionScope } from '@/lib/region-scope';
import { useRegionSelection } from '@/lib/region-selection-store';
import { stateChipLabel } from '@/lib/state-selection';
import { PointedKey } from './PointedKey';

/**
 * THE WELCOME'S REMINDERS PAGE (owner request, 2026-12-15): ask for notifications in the welcome, in context, in the same tone as the location page.
 *
 * Only built into the iOS wrapper (`ACTIVE_SCENES` leaves it out of every other build: reminders are local notifications and the web has none). Nothing asks
 * the phone for anything until the player taps the key: that tap is what shows iOS's own permission alert. "Maybe later" asks nothing and records nothing,
 * so the existing prompt after the FIRST FIND (`NotificationOnboarding`) can still ask once.
 *
 * It reuses that component's own rules and storage: `shouldOnboard` (never over a saved choice), `markAsked` (spent before the prompt, whatever the answer),
 * `writeOnboarding` and `grantedPrefs` (the default GAMEPLAY categories, at their existing caps and quiet hours; collection announcements, board nudges and
 * anything promotional stay off). No new notification type, schedule or cap. A denial is recorded and never asked again; Settings explains how to turn it on.
 */
type Phase = 'choose' | 'asking' | 'granted' | 'denied' | 'unavailable';

export function WelcomeReminders() {
  const scope = useRegionScope();
  const { selection, ready } = useRegionSelection(scope);
  const stateName = ready && selection.state ? stateChipLabel(selection) : null;
  const { update } = useNotificationPrefs(scope);
  const [phase, setPhase] = useState<Phase>('choose');
  const busy = useRef(false);

  const turnOn = async () => {
    if (busy.current) return;
    busy.current = true;
    setPhase('asking');
    try {
      const native = await loadNativeNotifications();
      if (!native) return setPhase('unavailable');
      const permission = await native.permission();
      if (!shouldOnboard({ asked: wasAsked(scope), hasStoredPrefs: hasStoredPrefs(scope), permission })) {
        // A choice already exists on this device (it answered before, or iOS Settings already allows reminders). Leave a saved choice alone, except that an allowed
        // permission the player has not themselves turned off means reminders ARE on, so the profile never disagrees with iOS.
        if (permission === 'granted' && !readUserOff()) update((current) => grantedPrefs(current));
        return setPhase(permission === 'granted' ? 'granted' : 'unavailable');
      }
      markAsked(scope);
      const result = needsOsPrompt(permission) ? await native.request() : permission;
      writeOnboarding(scope, result, new Date());
      if (result === 'granted') {
        writeUserOff(false);
        update((current) => grantedPrefs(current));
      }
      setPhase(result === 'granted' ? 'granted' : 'denied');
    } catch {
      setPhase('unavailable');
    } finally {
      busy.current = false;
    }
  };

  return (
    <>
      {stateName && (
        <p data-welcome-state className="mb-1 text-base font-extrabold text-gold-200">
          <span aria-hidden="true">{'\u{1F4CD}'}</span> {stateName}
        </p>
      )}
      <p className="text-[0.72rem] font-bold tracking-[0.28em] text-gold-300 uppercase">&#9670; Gentle reminders &#9670;</p>
      <h2 id="welcome-title" tabIndex={-1} className="font-display mt-1 text-[1.7rem] leading-tight font-bold text-gold-plate" style={{ outline: 'none' }}>
        Stay in the loop
      </h2>

      <div data-welcome-reminders className="welcome-prop mx-auto mt-3 w-full max-w-[19rem] px-4 py-3 text-left text-sm leading-relaxed text-violet-100">
        <p className="inline-block rounded-full border border-gold-500/60 bg-plum-900/70 px-2.5 py-0.5 text-[0.72rem] font-bold tracking-[0.08em] text-gold-200 uppercase">Recommended</p>
        <p className="mt-1.5 font-bold text-violet-50">Up to three reminders a day, between 10am and 7pm, about:</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-5">
          <li>Plants recorded in your region.</li>
          <li>The season, and your garden growing.</li>
          <li>Card facts.</li>
        </ul>
        <p className="mt-2 text-xs text-violet-200">Never promotional. Change or turn them off any time in your profile.</p>
      </div>

      <div className="mx-auto mt-3 w-full max-w-[19rem]" aria-live="polite">
        {(phase === 'choose' || phase === 'asking') && (
          <>
            <PointedKey disabled={phase === 'asking'} onClick={() => void turnOn()}>
              Turn on reminders (recommended)
            </PointedKey>
            <p className="mt-1 text-xs text-violet-300">Maybe later? Tap Next. You can turn them on in your profile.</p>
          </>
        )}
        {phase === 'granted' && <p data-welcome-reminders-status className="text-sm font-bold text-gold-200">Reminders are on.</p>}
        {phase === 'denied' && (
          <p data-welcome-reminders-status className="text-sm text-violet-100">
            Reminders are off. You can turn them on in your profile, or in iOS Settings under Plantdex.
          </p>
        )}
        {phase === 'unavailable' && (
          <p data-welcome-reminders-status className="text-sm text-violet-100">Reminders are not available here. You can set them up in your profile.</p>
        )}
      </div>
    </>
  );
}
