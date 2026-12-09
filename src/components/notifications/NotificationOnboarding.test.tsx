// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const native = vi.hoisted(() => ({
  permission: vi.fn(),
  request: vi.fn(),
}));
vi.mock('@/lib/native-wrapper/native-notifications', () => ({
  isNotificationWrapperBuild: () => true,
  loadNativeNotifications: async () => ({ permission: native.permission, request: native.request }),
}));
vi.mock('@/lib/region-scope', () => ({ useRegionScope: () => 'device' }));

import { NotificationOnboarding } from './NotificationOnboarding';
import { NOTIFICATION_PREFS_KEY, hasStoredPrefs, readPrefs, wasAsked, writePrefs } from '@/lib/notifications/preferences';
import { DEFAULT_PREFS } from '@/lib/notifications/types';
import { ONBOARDING_LINE } from '@/lib/notifications/onboarding';

let host: HTMLElement;
let root: Root;
beforeEach(() => {
  localStorage.clear();
  native.permission.mockReset().mockResolvedValue('prompt');
  native.request.mockReset();
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const mount = async () => {
  await act(async () => root.render(<NotificationOnboarding />));
};
/** What the real celebration does: a modal dialog with this class, then close. */
const celebrationCloses = async (cls = 'pd-cel-dialog') => {
  const dialog = document.createElement('dialog');
  dialog.className = cls;
  document.body.append(dialog);
  await act(async () => {
    dialog.dispatchEvent(new Event('close'));
    await Promise.resolve();
    await Promise.resolve();
  });
  dialog.remove();
};

describe('notification onboarding after the first discovery celebration', () => {
  it('asks nothing on mount or launch', async () => {
    await mount();
    expect(native.permission).not.toHaveBeenCalled();
    expect(native.request).not.toHaveBeenCalled();
  });

  it('ignores the close of any dialog that is not the discovery celebration', async () => {
    await mount();
    await celebrationCloses('some-other-dialog');
    expect(native.request).not.toHaveBeenCalled();
  });

  it('on the first celebration closing: shows the one line and requests the OS permission at once; a grant schedules the defaults', async () => {
    native.request.mockResolvedValue('granted');
    await mount();
    await celebrationCloses();
    expect(native.request).toHaveBeenCalledTimes(1);
    expect(host.textContent).toContain(ONBOARDING_LINE);
    const prefs = readPrefs('device');
    expect(prefs.enabled).toBe(true);
    expect(prefs.categories).toMatchObject({ companion: true, seasonal: true, regional: true, funFact: true, collection: false, leaderboard: false });
    expect(wasAsked('device')).toBe(true);
  });

  it('is once only: a second celebration closing never prompts again', async () => {
    native.request.mockResolvedValue('granted');
    await mount();
    await celebrationCloses();
    await celebrationCloses();
    expect(native.request).toHaveBeenCalledTimes(1);
  });

  it('a denial is recorded, enables nothing, and is never asked again', async () => {
    native.request.mockResolvedValue('denied');
    await mount();
    await celebrationCloses();
    expect(readPrefs('device').enabled).toBe(false);
    expect(hasStoredPrefs('device')).toBe(false);
    expect(wasAsked('device')).toBe(true);
    expect(localStorage.getItem('plantdex.notifications-onboarding.v1:device')).toContain('denied');
    await celebrationCloses();
    expect(native.request).toHaveBeenCalledTimes(1);
  });

  it('never overrides a preference the player already saved, and does not prompt', async () => {
    writePrefs('device', { ...DEFAULT_PREFS, enabled: false, categories: { ...DEFAULT_PREFS.categories, funFact: false } });
    const before = localStorage.getItem(`${NOTIFICATION_PREFS_KEY}:device`);
    await mount();
    await celebrationCloses();
    expect(native.request).not.toHaveBeenCalled();
    expect(localStorage.getItem(`${NOTIFICATION_PREFS_KEY}:device`)).toBe(before);
  });

  it('an OS that was already answered is not prompted again', async () => {
    native.permission.mockResolvedValue('denied');
    await mount();
    await celebrationCloses();
    expect(native.request).not.toHaveBeenCalled();
    expect(readPrefs('device').enabled).toBe(false);
  });
});
