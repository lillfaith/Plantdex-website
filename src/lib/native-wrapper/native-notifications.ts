/**
 * Native local-notification bridge for the iOS wrapper. TEST ONLY, flag-gated, inert on the web.
 *
 * Same contract as `native-haptics.ts`: the `if` on `NEXT_PUBLIC_NATIVE_WRAPPER` is a build-time literal, so
 * with the flag unset the body and every `@capacitor/*` import are removed from the static export. Outside a
 * native shell `isNativePlatform()` is false and `loadNativeNotifications()` resolves null.
 *
 * LOCAL ONLY. The remote-push plugin was removed from the project entirely (V1 fixes): no package, no Swift
 * dependency, no entitlement. Remote push would need an APNs key and a device-token table (docs/release/engage/push-plan.md).
 * The OS permission is requested only through `request()`, which the app calls from one contextual place.
 */
import { ID_FLOOR } from '../notifications/schedule';
import type { PlannedNotification } from '../notifications/types';

export type NotificationPermission = 'granted' | 'denied' | 'prompt';

export interface NativeNotifications {
  permission(): Promise<NotificationPermission>;
  request(): Promise<NotificationPermission>;
  /** Ids of our own pending notifications only (ids at or above `ID_FLOOR`). */
  pendingIds(): Promise<number[]>;
  cancel(ids: readonly number[]): Promise<void>;
  schedule(planned: readonly PlannedNotification[]): Promise<void>;
  /** Calls back with the route carried in a tapped notification's payload. Returns an unsubscribe. */
  onTap(cb: (route: unknown) => void): Promise<() => void>;
}

function mapPermission(display: string): NotificationPermission {
  return display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'prompt';
}

let handle: NativeNotifications | null = null;
let loading: Promise<NativeNotifications | null> | null = null;

export function isNotificationWrapperBuild(): boolean {
  return process.env.NEXT_PUBLIC_NATIVE_WRAPPER === 'on';
}

export function loadNativeNotifications(): Promise<NativeNotifications | null> {
  if (process.env.NEXT_PUBLIC_NATIVE_WRAPPER !== 'on') return Promise.resolve(null);
  if (handle) return Promise.resolve(handle);
  loading ??= (async () => {
    try {
      const [{ Capacitor }, { LocalNotifications }] = await Promise.all([
        import('@capacitor/core'),
        import('@capacitor/local-notifications'),
      ]);
      if (!Capacitor.isNativePlatform()) return null;
      handle = {
        permission: async () => mapPermission((await LocalNotifications.checkPermissions()).display),
        request: async () => mapPermission((await LocalNotifications.requestPermissions()).display),
        pendingIds: async () => (await LocalNotifications.getPending()).notifications.map((n) => n.id).filter((id) => id >= ID_FLOOR),
        cancel: async (ids) => {
          if (ids.length > 0) await LocalNotifications.cancel({ notifications: ids.map((id) => ({ id })) });
        },
        schedule: async (planned) => {
          if (planned.length === 0) return;
          await LocalNotifications.schedule({
            notifications: planned.map((n) => ({
              id: n.id,
              title: n.title,
              body: n.body,
              schedule: { at: n.fireAt, allowWhileIdle: true },
              extra: { route: n.route },
            })),
          });
        },
        onTap: async (cb) => {
          const l = await LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
            cb((event.notification.extra as { route?: unknown } | undefined)?.route);
          });
          return () => void l.remove();
        },
      };
      return handle;
    } catch {
      return null;
    }
  })();
  return loading;
}
