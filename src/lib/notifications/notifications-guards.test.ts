import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NOTIFICATION_ASKED_KEY, NOTIFICATION_HISTORY_KEY, NOTIFICATION_PLANNED_KEY, NOTIFICATION_PREFS_KEY } from './preferences';

const sources: string[] = [];
(function walk(dir: string) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.tsx?$/.test(name) && !/\.test\./.test(name)) sources.push(p.replace(/\\/g, '/'));
  }
})('src');
const text = (p: string) => readFileSync(p, 'utf8');

describe('notification guards', () => {
  it('every stored key is under plantdex. so account deletion sweeps it', () => {
    for (const k of [NOTIFICATION_PREFS_KEY, NOTIFICATION_HISTORY_KEY, NOTIFICATION_PLANNED_KEY, NOTIFICATION_ASKED_KEY]) expect(k.startsWith('plantdex.')).toBe(true);
  });

  it('remote push is installed but not activated anywhere', () => {
    expect(sources.filter((p) => /(from|import\()\s*'@capacitor\/push/.test(text(p)))).toEqual([]);
  });

  it('the local-notifications plugin is imported only inside the flag-gated wrapper folder', () => {
    const users = sources.filter((p) => /@capacitor\/local-notifications/.test(text(p)));
    expect(users).toEqual(['src/lib/native-wrapper/native-notifications.ts']);
    const src = text(users[0]!);
    const guard = src.indexOf("process.env.NEXT_PUBLIC_NATIVE_WRAPPER !== 'on'");
    expect(guard).toBeGreaterThan(-1);
    expect(src.indexOf("import('@capacitor/local-notifications')")).toBeGreaterThan(guard);
  });

  it('the OS permission is requested from exactly two places: the post-discovery ask and the settings switch', () => {
    const callers = sources.filter((p) => /\.request\(\)/.test(text(p)) && /notifications/i.test(p));
    expect(callers.sort()).toEqual([
      'src/components/notifications/NotificationAsk.tsx',
      'src/components/notifications/NotificationSettings.tsx',
    ]);
    // Never on launch: the bridge only reads the permission.
    expect(text('src/components/notifications/NotificationBridge.tsx')).not.toMatch(/\.request\(/);
    // The ask requires a saved find and is spent by either answer.
    const ask = text('src/components/notifications/NotificationAsk.tsx');
    expect(ask).toMatch(/discoveredCount > 0/);
    expect(ask).toMatch(/wasAsked\(scope\)/);
    expect(ask).toMatch(/markAsked\(scope\)/);
  });

  it('the ask never appears inside the reward sequence: only when no outcome is on screen, or on Home', () => {
    const panel = text('src/components/scan/ScanPanel.tsx');
    // Exactly one mount, guarded so it cannot render while a confirmed outcome (and its celebration) is open.
    expect(panel.match(/<NotificationAsk \/>/g)).toHaveLength(1);
    expect(panel).toMatch(/!confirmed && !result && !busy && <NotificationAsk \/>/);
    expect(text('src/app/page.tsx')).toMatch(/<NotificationAsk \/>/);
    // And it holds off while any dialog (the celebration is one) is open.
    expect(text('src/components/notifications/NotificationAsk.tsx')).toMatch(/dialog\[open\]/);
  });

  it('the scheduler modules read no clock, storage or network', () => {
    for (const f of ['content', 'schedule', 'deep-link']) {
      const s = text(`src/lib/notifications/${f}.ts`).replace(/\/\*[\s\S]*?\*\//g, '');
      expect(s).not.toMatch(/Date\.now\(\)|new Date\(\)|Math\.random|localStorage|fetch\(/);
    }
  });
});
