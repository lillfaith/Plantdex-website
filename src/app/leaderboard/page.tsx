import type { Metadata } from 'next';
import { PageAtmosphere } from '@/components/PageAtmosphere';
import { SupportContactLink } from '@/components/leaderboard/SupportContactLink';
import { FieldBoardView } from '@/components/leaderboard/FieldBoardView';

export const metadata: Metadata = {
  title: 'Field Board',
  description:
    'A standing built from field work: species found, Field Journal entries counted (no points) and research challenges completed. Opt-in, and self-reported rather than verified.',
};

export default function LeaderboardPage() {
  // The page background is a fixed atmosphere layer; the screen itself (in the board component) carries the lavender ground attributes.
  return (
    <>
      <PageAtmosphere theme="collection" />
      <FieldBoardView />
      <div className="mx-auto max-w-xl px-4 pb-28">
        <SupportContactLink subject="Field Board" lead="Report a name from its row on the board, or" />
      </div>
    </>
  );
}
