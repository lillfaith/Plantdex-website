'use client';

import { DENIED_HELP } from '@/lib/notifications/onboarding';
import { useEffect, useMemo, useState } from 'react';
import { useHerbdex } from '@/state/HerbdexProvider';
import { useRegionScope } from '@/lib/region-scope';
import { useRegionSelection } from '@/lib/region-selection-store';
import { isNotificationWrapperBuild, loadNativeNotifications, type NativeNotifications } from '@/lib/native-wrapper/native-notifications';
import { cardOfTheDaySource } from '@/lib/notifications/card-of-the-day-source';
import { markAsked, writeUserOff } from '@/lib/notifications/preferences';
import { grantedPrefs } from '@/lib/notifications/onboarding';
import { useNotificationPrefs } from '@/lib/notifications/prefs-store';
import { plan } from '@/lib/notifications/schedule';
import { CATEGORY_LABEL, NOTIFICATION_CATEGORIES, type NotificationCategory, type NotificationPrefs } from '@/lib/notifications/types';
import { MICRO_LABEL } from '../ui/accents';

const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const fromTime = (v: string) => {
  const [h, m] = v.split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h! * 60 + m! : null;
};

/**
 * Reminder settings, on the profile. Offered only in the app build: in a plain browser notifications cannot be
 * delivered, and a switch that does nothing would be a false promise. A collapsed disclosure like the region
 * setting beside it. Remembered on this device (see `preferences.ts`).
 */
export function NotificationSettings() {
  if (!isNotificationWrapperBuild()) return null;
  return <Settings />;
}

function Settings() {
  const scope = useRegionScope();
  const { prefs, update } = useNotificationPrefs(scope);
  const { state } = useHerbdex();
  const { selection } = useRegionSelection(scope);
  const [native, setNative] = useState<NativeNotifications | null>(null);
  const [permission, setPermission] = useState<'granted' | 'denied' | 'prompt' | 'unavailable'>('unavailable');
  const [now] = useState(() => new Date());

  useEffect(() => {
    // Read the OS answer now and again whenever the app returns to the foreground (a change made in iOS Settings shows up here).
    const read = () =>
      void loadNativeNotifications().then(async (n) => {
        setNative(n);
        if (n) setPermission(await n.permission());
      });
    read();
    const onVisible = () => {
      if (document.visibilityState === 'visible') read();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  const upcoming = useMemo(
    () => plan({ now, prefs: { ...prefs, enabled: true }, state, regions: selection.regions, board: null, cardOfTheDay: cardOfTheDaySource, days: 4 }).slice(0, 4),
    [now, prefs, state, selection.regions],
  );

  const turnOn = async () => {
    markAsked(scope);
    if (!native) return;
    const result = permission === 'granted' ? 'granted' : await native.request();
    setPermission(result);
    if (result === 'granted') {
      writeUserOff(false);
      update((p) => ({ ...p, enabled: true }));
    }
  };
  const set = (patch: (p: NotificationPrefs) => NotificationPrefs) => update(patch);
  // What the player sees is what will happen: iOS denying reminders means they are off, whatever the saved switch says.
  const osDenied = !!native && permission === 'denied';
  const summary = osDenied ? 'Off in iOS Settings' : !prefs.enabled ? 'Off' : `On · up to ${prefs.maxPerDay} a day`;

  return (
    <details className="panel p-4 sm:p-5" data-notification-settings>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3">
        <span className="min-w-0">
          <span className={`${MICRO_LABEL} block text-violet-300`}>Reminders</span>
          <span className="mt-0.5 block truncate text-sm font-bold text-violet-100">{summary}</span>
        </span>
        <span className="shrink-0 text-sm font-bold text-gold-300 underline underline-offset-2">Change</span>
      </summary>

      <div className="mt-3 space-y-4 text-sm text-violet-100">
        <p className="text-xs leading-relaxed text-violet-300">
          Friendly nudges to come back and look outdoors. Each one says only what is true of your collection or of
          the cards, and tapping it opens the right screen. Remembered on this device; nothing is sent to a server.
        </p>

        {permission === 'denied' && (
          <p className="text-xs leading-relaxed text-mystery-pink">{DENIED_HELP}</p>
        )}
        {!native && (
          <p className="text-xs leading-relaxed text-violet-300">Reminders are delivered by the Plantdex iOS app. Here is what they would look like.</p>
        )}

        <label className="flex min-h-11 items-center justify-between gap-3 font-bold">
          <span>Send me reminders</span>
          <input
            type="checkbox"
            className="h-5 w-5 accent-gold-400"
            checked={prefs.enabled && !osDenied}
            disabled={osDenied}
            onChange={(e) => {
              if (e.target.checked) void turnOn();
              else {
                writeUserOff(true); // the player's own off: the OS-permission sync never switches it back on
                set((p) => ({ ...p, enabled: false }));
              }
            }}
          />
        </label>

        <fieldset className="space-y-1" disabled={!prefs.enabled && !!native}>
          <legend className={`${MICRO_LABEL} mb-1 text-violet-300`}>What to hear about</legend>
          {NOTIFICATION_CATEGORIES.map((c: NotificationCategory) => (
            <label key={c} className="flex min-h-11 items-start justify-between gap-3">
              <span>
                <span className="block font-semibold">{CATEGORY_LABEL[c].title}</span>
                <span className="block text-xs text-violet-300">{CATEGORY_LABEL[c].blurb}</span>
              </span>
              <input
                type="checkbox"
                className="mt-1 h-5 w-5 shrink-0 accent-gold-400"
                checked={prefs.categories[c]}
                onChange={(e) => set((p) => ({ ...p, categories: { ...p.categories, [c]: e.target.checked } }))}
              />
            </label>
          ))}
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className={`${MICRO_LABEL} block text-violet-300`}>Most per day</span>
            <select
              className="mt-1 min-h-11 w-full rounded-lg border border-violet-400/40 bg-plum-900 px-2"
              value={prefs.maxPerDay}
              onChange={(e) => set((p) => ({ ...p, maxPerDay: Number(e.target.value) as 1 | 2 | 3 }))}
            >
              <option value={1}>1</option>
              <option value={2}>2</option>
              <option value={3}>3</option>
            </select>
          </label>
          <label className="block">
            <span className={`${MICRO_LABEL} block text-violet-300`}>Usual time</span>
            <input
              type="time"
              className="mt-1 min-h-11 w-full rounded-lg border border-violet-400/40 bg-plum-900 px-2"
              value={toTime(prefs.deliveryMinutes)}
              onChange={(e) => {
                const m = fromTime(e.target.value);
                if (m !== null) set((p) => ({ ...p, deliveryMinutes: m }));
              }}
            />
          </label>
          {prefs.categories.cardOfTheDay && (
            <label className="col-span-2 block">
              <span className={`${MICRO_LABEL} block text-violet-300`}>Card of the Day time</span>
              <input
                type="time"
                className="mt-1 min-h-11 w-full rounded-lg border border-violet-400/40 bg-plum-900 px-2"
                value={toTime(prefs.cardOfTheDayMinutes)}
                onChange={(e) => {
                  const m = fromTime(e.target.value);
                  if (m !== null) set((p) => ({ ...p, cardOfTheDayMinutes: m }));
                }}
              />
            </label>
          )}
        </div>

        <div>
          <label className="flex min-h-11 items-center justify-between gap-3 font-semibold">
            <span>Quiet hours</span>
            <input
              type="checkbox"
              className="h-5 w-5 accent-gold-400"
              checked={prefs.quietHours.enabled}
              onChange={(e) => set((p) => ({ ...p, quietHours: { ...p.quietHours, enabled: e.target.checked } }))}
            />
          </label>
          {prefs.quietHours.enabled && (
            <div className="grid grid-cols-2 gap-3">
              {(['startMinutes', 'endMinutes'] as const).map((field) => (
                <label key={field} className="block">
                  <span className="block text-xs text-violet-300">{field === 'startMinutes' ? 'From' : 'Until'}</span>
                  <input
                    type="time"
                    className="mt-1 min-h-11 w-full rounded-lg border border-violet-400/40 bg-plum-900 px-2"
                    value={toTime(prefs.quietHours[field])}
                    onChange={(e) => {
                      const m = fromTime(e.target.value);
                      if (m !== null) set((p) => ({ ...p, quietHours: { ...p.quietHours, [field]: m } }));
                    }}
                  />
                </label>
              ))}
            </div>
          )}
        </div>

        <div data-notification-preview>
          <p className={`${MICRO_LABEL} mb-1 text-violet-300`}>Coming up</p>
          {upcoming.length === 0 ? (
            <p className="text-xs text-violet-300">Nothing to say yet. Find a plant and there will be something to look forward to.</p>
          ) : (
            <ul className="space-y-2">
              {upcoming.map((n) => (
                <li key={n.id} className="rounded-xl border border-violet-400/25 bg-plum-900/60 p-3">
                  <p className="text-xs text-violet-300">
                    {n.fireAt.toLocaleDateString(undefined, { weekday: 'short' })} {toTime(n.fireAt.getHours() * 60 + n.fireAt.getMinutes())}
                  </p>
                  <p className="font-bold">{n.title}</p>
                  <p className="text-xs text-violet-200">{n.body}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </details>
  );
}
