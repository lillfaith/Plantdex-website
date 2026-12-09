import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (p: string) => readFileSync(p, 'utf8');

describe('remote push is not part of the app', () => {
  it('has no push plugin in package.json, the lockfile or the Swift package', () => {
    for (const f of ['package.json', 'package-lock.json', 'ios/App/CapApp-SPM/Package.swift']) {
      expect(read(f).toLowerCase(), f).not.toContain('push-notifications');
      expect(read(f), f).not.toContain('CapacitorPushNotifications');
    }
  });
  it('has no APNs entitlement', () => {
    expect(read('ios/App/App/Info.plist')).not.toContain('aps-environment');
  });
  it('keeps local notifications installed', () => {
    expect(read('package.json')).toContain('@capacitor/local-notifications');
    expect(read('ios/App/CapApp-SPM/Package.swift')).toContain('CapacitorLocalNotifications');
  });
});
