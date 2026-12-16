/**
 * THE ONE GUEST CARD. A signed-out player may collect exactly ONE card from an in-app camera identification;
 * a second asks them to create an account, and the first goes with them when they do.
 *
 * Pure bookkeeping, no store and no reducer: the card itself is collected through the ordinary `discover()` the
 * scan confirm already calls, so XP, mastery and idempotency stay the reducer's business. This file only remembers
 * WHICH card was the guest card, and whether it has been carried into an account.
 *
 * Device-scoped on purpose: signed out there is no account to key by. The record is written once and never edited.
 */
import { useSyncExternalStore } from 'react';

export const GUEST_CARD_KEY = 'plantdex.guest-card.v1';
const EVENT = 'plantdex:guest-card';

export interface GuestCard {
  herbId: string;
  /** ISO time it was collected on this device. */
  at: string;
  /** Set once the card has been written to an account. */
  transferred?: boolean;
}

function read(): GuestCard | null {
  try {
    const raw = window.localStorage.getItem(GUEST_CARD_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<GuestCard>;
    return typeof value.herbId === 'string' && typeof value.at === 'string' ? (value as GuestCard) : null;
  } catch {
    return null;
  }
}

function write(card: GuestCard): void {
  try {
    window.localStorage.setItem(GUEST_CARD_KEY, JSON.stringify(card));
  } catch {
    /* a blocked store only costs the memory of the slot */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function guestCard(): GuestCard | null {
  return read();
}

/** True while the one guest slot is still free. Fails closed (no free card) when storage is blocked. */
export function guestSlotFree(): boolean {
  try {
    return window.localStorage.getItem(GUEST_CARD_KEY) === null;
  } catch {
    return false;
  }
}

export function recordGuestCard(herbId: string, at = new Date().toISOString()): void {
  if (read()) return; // write-once
  write({ herbId, at });
}

export function markGuestCardTransferred(): void {
  const card = read();
  if (card && !card.transferred) write({ ...card, transferred: true });
}

function subscribe(listener: () => void): () => void {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

/** Reactive "may this signed-out player still collect a free first card?". Server render: yes, so a static page never flashes the "create an account" wording at a player who still has it. */
export function useGuestSlotFree(): boolean {
  return useSyncExternalStore(subscribe, guestSlotFree, () => true);
}

export const GUEST_FIRST_LINE = 'Your first card is free. Collect it now, no account needed.';
export const GUEST_SAVED_LINE = 'Collected on this device. Create an account to keep it and keep collecting.';
export const GUEST_SECOND_LINE = 'Create an account to keep collecting. Your first card comes with you.';
