import type { Metadata } from 'next';
import { PageAtmosphere } from '@/components/PageAtmosphere';
import { SupportContactLink } from '@/components/leaderboard/SupportContactLink';
import { FieldBoardView } from '@/components/leaderboard/FieldBoardView';

export const metadata: Metadata = {
  title: 'Field Board',
  description:
    'A standing built from field work: species found, with Field Journal entries counted but earning no points. Field Research challenges completed in an earlier season keep their points; no new ones are awarded. Opt-in, and self-reported rather than verified.',
};

export default function LeaderboardPage() {
  // The page background is a fixed atmosphere layer; the screen itself (in the board component) carries the lavender ground attributes.
  return (
    <>
      <PageAtmosphere theme="collection" />
      <FieldBoardView />
      <div className="mx-auto max-w-xl px-4 pb-6">
        <SupportContactLink subject="Field Board" lead="Report a name from its row on the board, or" />
      </div>
    </>
  );
}
