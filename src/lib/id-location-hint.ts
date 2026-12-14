/**
 * WHETHER A SCAN MAY CARRY THE PLAYER'S ROUNDED AREA TO THE IDENTIFICATION VENDOR. Off by default, in two places.
 *
 * The question that keeps it off: does plant.id (Kindwise) retain a coordinate sent with a photograph, and for how long? Nobody here
 * has been able to verify that, so the area is not sent and nothing claims it improves identification. The steps for the owner to
 * check and then turn it on are in `docs/privacy-app-store-checklist.md`.
 *
 *   - CLIENT: build flag `NEXT_PUBLIC_ID_LOCATION_HINT` (`next.config.ts` makes it the literal 'off' unless exactly 'on'). Read inline in
 *     the comparison so the bundler can evaluate it.
 *   - SERVER: `IDENTIFY_LOCATION_HINT=on` on the `identify-plant` function. Unset, the function IGNORES `hint_lat` / `hint_lon` even if
 *     a client sends them, so an old or modified client cannot switch the hint on by itself.
 *
 * Both must be on for a point to reach the vendor. Only the rounded (0.1 degree, about 7 miles) point is ever involved.
 */
export function idLocationHintEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ID_LOCATION_HINT === 'on';
}

/**
 * The sentence the photo-sending sheet adds, or null. It is said only when the hint is enabled AND a rounded point exists for this
 * player; with the hint off it is never mentioned, because nothing is sent.
 */
export function idLocationHintConsentSentence(hasRoundedArea: boolean): string | null {
  return idLocationHintEnabled() && hasRoundedArea
    ? 'An approximate area (about 7 miles, not your exact position) is sent with the photos to help the suggestion.'
    : null;
}
