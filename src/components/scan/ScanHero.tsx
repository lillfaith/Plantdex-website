'use client';

import { CollectFlow } from './CollectFlow';
import { ScanAccent } from './ScanAccents';
import { useActiveQuest, useQuestOrigin } from '../quests/useActiveQuest';
import './scan-hero.css';

/**
 * THE PANEL ABOVE THE CAMERA: the existing Find > Scan > Unlock > Collect animation, centred and large, tucked a few pixels behind the camera panel.
 * When the player came from an active quest it also says, in one short line, what they are out here to find. That line is display-only, like the back
 * link: it reads the quest origin and the trail's own progress, and nothing here reaches the identify request or records anything.
 */
export function ScanHero() {
  const origin = useQuestOrigin();
  const quest = useActiveQuest();
  const step = origin && quest && quest.trailId === origin.trailId ? (quest.steps.find((s) => s.habitat === origin.habitat && !s.done) ?? quest.next) : null;
  const objective = step ? `${quest?.name.replace(/ Habitat Trail$/, ' Trail')} · Find a ${step.label} plant` : null;
  return (
    <div className="scan-hero" data-scan-hero>
      {objective && (
        <p className="scan-hero__objective" data-scan-objective>
          {objective}
        </p>
      )}
      <CollectFlow hero />
      {/* Flowers and grass growing from the top edge of the camera panel that follows. */}
      <ScanAccent name="tuft" className="scan-accent--tuft-l" />
      <ScanAccent name="bloomPink" className="scan-accent--bloom-l" />
      <ScanAccent name="bloomGold" className="scan-accent--bloom-r" />
      <ScanAccent name="tuft" className="scan-accent--tuft-r" />
    </div>
  );
}
