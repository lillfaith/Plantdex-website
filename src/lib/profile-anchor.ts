/**
 * OPENING A PART OF A PLANT PROFILE THAT LIVES INSIDE A TAB.
 *
 * `#card-mastery` (the "Learn this card" button) points at a section inside the Mastery tab, and a tab that is not showing is hidden, so scrolling to it does
 * nothing visible. The tabs already listened for `hashchange`, but `next/link` changes the hash with `history.pushState`, which fires no such event, and a plain
 * anchor fires none when the hash is already the same. So the button scrolled a little and the card appeared to ignore it. This event is the one door:
 * anything that wants an anchor inside a profile tab opens that tab and scrolls to it by dispatching it.
 */
export const OPEN_PROFILE_ANCHOR_EVENT = 'plantdex:open-profile-anchor';

export function openProfileAnchor(id: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_PROFILE_ANCHOR_EVENT, { detail: id }));
}
