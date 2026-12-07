/**
 * WHAT A FIRST FIND EARNS, SAID BEFORE ANYBODY IS ASKED FOR EFFORT.
 *
 * Pure copy and one pure decision. The reward line names only what the rules give: the
 * `first-find` badge and the `amber-ring` frame. It never prints an XP figure, because the XP a
 * find pays belongs to the plant's own card and this surface cannot know which plant it will be.
 */
export const EARN_LINE = 'Collect your first card and watch it take root.';

export const REWARD_LINE = 'Your first find earns the First Find badge and unlocks the Amber Ring profile frame.';

/** What has to be true for a find to count, stated before capture. */
export const COLLECT_REQUIREMENTS = [
  'the in-app camera',
  'a signed-in account',
  'a confirmed match with a Plantdex card',
] as const;

export interface FirstQuestActions {
  readonly primary: { readonly label: string; readonly href: string };
  readonly secondary: { readonly label: string; readonly href: string } | null;
  readonly note: string;
}

/**
 * Signed out, collecting is not possible, and the page says so instead of letting somebody
 * photograph a plant and find out afterwards. Identification alone needs no account.
 */
export function firstQuestActions(input: { signedIn: boolean; accountsConfigured: boolean }): FirstQuestActions {
  if (input.signedIn || !input.accountsConfigured) {
    return {
      primary: { label: 'Find my first plant', href: '/scan' },
      secondary: null,
      note: input.signedIn ? '' : 'Accounts are not available here, so a scan can only identify.',
    };
  }
  return {
    primary: { label: 'Sign in to collect', href: '/account?returnTo=%2Fscan%2F' },
    secondary: { label: 'Identify only', href: '/scan' },
    note: 'Without an account a scan can identify a plant but cannot collect its card.',
  };
}
