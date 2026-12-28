import type { RuleTrigger } from './rules';

/** One small weather or time-of-day glyph per row, chosen by what triggered it. */
export type GlyphKind = 'rain' | 'cloud' | 'sunset' | 'sunrise';

/** A calendar note has no weather or time-of-day to draw, so it carries no glyph (an unrelated icon would imply a trigger it does not have). */
const GLYPH: Record<RuleTrigger, GlyphKind | null> = {
  rain_onset: 'rain',
  overcast_onset: 'cloud',
  sunset: 'sunset',
  local_morning: 'sunrise',
  local_stage_start: null,
};

export function glyphFor(trigger: RuleTrigger | undefined): GlyphKind | null {
  return trigger ? (GLYPH[trigger] ?? null) : null;
}
