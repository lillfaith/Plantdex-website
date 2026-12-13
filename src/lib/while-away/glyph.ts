import type { RuleTrigger } from './rules';

/** One small weather or time-of-day glyph per row, chosen by what triggered it. */
export type GlyphKind = 'rain' | 'cloud' | 'sunset' | 'sunrise';

const GLYPH: Record<RuleTrigger, GlyphKind> = {
  rain_onset: 'rain',
  overcast_onset: 'cloud',
  sunset: 'sunset',
  local_morning: 'sunrise',
};

export function glyphFor(trigger: RuleTrigger | undefined): GlyphKind | null {
  return trigger ? (GLYPH[trigger] ?? null) : null;
}
