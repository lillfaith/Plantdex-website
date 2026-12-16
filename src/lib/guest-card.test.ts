// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { GUEST_CARD_KEY, guestCard, guestSlotFree, markGuestCardTransferred, recordGuestCard } from './guest-card';

beforeEach(() => window.localStorage.clear());

describe('the one guest card', () => {
  it('is free until a card is recorded, then never again', () => {
    expect(guestSlotFree()).toBe(true);
    recordGuestCard('rubus-spp', '2026-12-16T10:00:00.000Z');
    expect(guestSlotFree()).toBe(false);
    expect(guestCard()).toEqual({ herbId: 'rubus-spp', at: '2026-12-16T10:00:00.000Z' });
  });
  it('is write-once: a second card cannot replace the first', () => {
    recordGuestCard('a', '2026-12-16T10:00:00.000Z');
    recordGuestCard('b', '2026-12-17T10:00:00.000Z');
    expect(guestCard()?.herbId).toBe('a');
  });
  it('remembers the transfer without losing the card', () => {
    recordGuestCard('a', '2026-12-16T10:00:00.000Z');
    markGuestCardTransferred();
    expect(guestCard()).toMatchObject({ herbId: 'a', transferred: true });
    expect(guestSlotFree()).toBe(false);
  });
  it('treats an unreadable record as no card rather than throwing', () => {
    window.localStorage.setItem(GUEST_CARD_KEY, '{not json');
    expect(guestCard()).toBeNull();
  });
});

import { readFileSync } from 'node:fs';
describe('the guest card cannot touch a signed-in scan', () => {
  const panel = readFileSync('src/components/scan/ScanPanel.tsx', 'utf8');
  it('is reachable only signed out, from the camera, for a card not already held, above the confidence floor', () => {
    expect(panel).toContain('const guestEligible = !user && collectAllowed(sentChannel) && !wasHeld && guestSlotFree();');
    expect(panel).toContain('const guestCollect = guestEligible && meetsReceiptFloor(floorScore);');
    // The signed-in decision is the one it always was.
    expect(panel).toContain('decideConfirm({ ...gate, claim })');
    expect(panel).toContain('const claim = shouldClaim(gate) ? await claimDiscovery(receipt!.id) : null;');
  });
  it('is recorded only once the ordinary discover() has really awarded the card', () => {
    expect(panel).toContain('if (guestCollect && outcome.awarded) recordGuestCard(herb.id);');
  });
});
