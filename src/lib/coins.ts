/**
 * Coins and the Card of the Day, client side. Both are SERVER-AUTHORITATIVE: this module only reads.
 * Coins are a separate currency from XP and from Field Board points, have no real-world value, and are
 * never stored on the device. Every function answers null when the backend is absent or not yet migrated,
 * and the UI then renders nothing.
 */
import { supabase } from './supabase-client';

export interface CardOfTheDayInfo {
  readonly day: string;
  readonly herbId: string;
  readonly reward: number;
  readonly completed: boolean;
  readonly resetsAt: number;
  readonly payoutsEnabled: boolean;
  /** XP the day's capture earns. 0 when the server predates it (0028), so nothing is advertised that the server does not pay. */
  readonly xpReward?: number;
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object';

export function parseCardOfTheDay(data: unknown): CardOfTheDayInfo | null {
  if (!isObject(data) || typeof data.herb_id !== 'string' || typeof data.day !== 'string') return null;
  const resetsAt = typeof data.resets_at === 'string' ? Date.parse(data.resets_at) : NaN;
  if (!Number.isFinite(resetsAt)) return null;
  return {
    day: data.day,
    herbId: data.herb_id,
    reward: typeof data.reward === 'number' ? data.reward : 0,
    completed: data.completed === true,
    resetsAt,
    payoutsEnabled: data.payouts_enabled === true,
    xpReward: typeof data.xp_reward === 'number' && data.xp_reward > 0 ? data.xp_reward : 0,
  };
}

export async function fetchCardOfTheDay(): Promise<CardOfTheDayInfo | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('card_of_the_day');
    return error ? null : parseCardOfTheDay(data);
  } catch {
    return null;
  }
}

export async function fetchCoinBalance(): Promise<number | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('coin_balance');
    if (error) return null;
    const n = typeof data === 'string' ? Number(data) : data;
    return typeof n === 'number' && Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

/** "5h 12m 03s" until the fixed 00:00 UTC reset. Never negative. */
export function formatCountdown(msLeft: number): string {
  const total = Math.max(0, Math.floor(msLeft / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

/** "22h 24m": no seconds, so it fits one line at 320px. Never negative. */
export function formatCountdownShort(msLeft: number): string {
  const total = Math.max(0, Math.floor(msLeft / 60000));
  return `${Math.floor(total / 60)}h ${String(total % 60).padStart(2, '0')}m`;
}
