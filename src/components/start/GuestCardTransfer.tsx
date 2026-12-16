'use client';

import { useEffect, useRef } from 'react';
import { useAuth } from '@/state/AuthProvider';
import { useHerbdex } from '@/state/HerbdexProvider';
import { getCatalogueEntry } from '@/lib/catalogue';
import { guestCard, markGuestCardTransferred } from '@/lib/guest-card';

/**
 * Carries the one guest card into the account the player has just signed into. It uses the ordinary `discover()`,
 * stamped with the day it was really collected, so nothing is awarded twice and no new write path exists. Mounted once
 * in the shell, silent, and a no-op for everybody without a pending guest card.
 */
export function GuestCardTransfer() {
  const { user } = useAuth();
  const { ready, discover } = useHerbdex();
  const ran = useRef(false);
  useEffect(() => {
    if (!user || !ready || ran.current) return;
    const card = guestCard();
    if (!card || card.transferred) return;
    ran.current = true;
    const herb = getCatalogueEntry(card.herbId);
    if (herb) discover(herb, card.at);
    markGuestCardTransferred();
  }, [user, ready, discover]);
  return null;
}
