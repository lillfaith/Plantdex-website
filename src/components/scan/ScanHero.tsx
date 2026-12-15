'use client';

import { useActiveQuest, useQuestOrigin } from '../quests/useActiveQuest';
import './scan-hero.css';

/**
 * THE LINE ABOVE THE CAMERA PANEL, only when the player came from an active quest: in one short line, what they are out here to find. It is display-only, like
 * the back link: it reads the quest origin and the trail's own progress, and nothing here reaches the identify request or records anything. Without a quest it
 * renders nothing: the how-it-works animation that used to sit here is now the pixel companion framed INSIDE the camera panel (`ObservationPhotos`).
 */
export function ScanHero() {
  const origin = useQuestOrigin();
  const quest = useActiveQuest();
  const step = origin && quest ? (quest.steps.find((s) => s.habitat === origin.habitat && !s.done) ?? quest.next) : null;
  const objective = step ? `Georgia Trail \u00b7 Find a ${step.label} plant` : null;
  if (!objective) return null;
  return (
    <div className="scan-hero" data-scan-hero>
      <p className="scan-hero__objective" data-scan-objective>
        {objective}
      </p>
    </div>
  );
}
