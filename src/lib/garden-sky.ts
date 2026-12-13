/**
 * THE GARDEN SKY FOLLOWS THE DEVICE CLOCK, AND NOTHING ELSE.
 *
 * Pure: it names the four phases, their colours and their boundaries, and turns an instant into a phase. It reads no store, no quest region, no location, no
 * weather and no permission. The device's own time zone is the only input: `date.getHours()` is the wall clock where the player is standing, so travel, a
 * daylight-saving change and a manual clock change are all reflected the next time the clock is read. A second parameter lets a test (or a comparison of two
 * zones) ask the same question for a named IANA zone with the same rule.
 *
 *   Dawn   05:00-07:59   dusty pink   #E2BDD3
 *   Day    08:00-16:59   soft blue    #ADCEE0
 *   Dusk   17:00-19:59   muted lilac  #AB8AC4
 *   Night  20:00-04:59   deep violet  #40375F
 */
export type SkyPhase = 'dawn' | 'day' | 'dusk' | 'night';

export const SKY_PHASES = ['dawn', 'day', 'dusk', 'night'] as const;

export const SKY_COLOR: Record<SkyPhase, string> = {
  dawn: '#E2BDD3',
  day: '#ADCEE0',
  dusk: '#AB8AC4',
  night: '#40375F',
};

/** Minutes after local midnight at which each phase begins (night begins at 20:00 and runs to 05:00). */
export const SKY_STARTS = { dawn: 5 * 60, day: 8 * 60, dusk: 17 * 60, night: 20 * 60 } as const;

/** How often an open Garden re-reads the clock. It also re-reads the moment the app returns to the foreground. */
export const SKY_RECHECK_MS = 60_000;

export function skyPhaseForMinutes(minutes: number): SkyPhase {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  if (m >= SKY_STARTS.night || m < SKY_STARTS.dawn) return 'night';
  if (m >= SKY_STARTS.dusk) return 'dusk';
  if (m >= SKY_STARTS.day) return 'day';
  return 'dawn';
}

/** Minutes after local midnight: the device's own zone when `timeZone` is omitted, otherwise the named IANA zone. */
export function localMinutes(date: Date, timeZone?: string): number {
  if (!timeZone) return date.getHours() * 60 + date.getMinutes();
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return (get('hour') % 24) * 60 + get('minute');
}

export function skyPhaseAt(date: Date, timeZone?: string): SkyPhase {
  return skyPhaseForMinutes(localMinutes(date, timeZone));
}

/**
 * HOW BRIGHT THE SCENE IS. The whole scene is a little darker at night and brightest in the afternoon, a gentle curve that stays readable at both ends:
 * the floor (0.78) is dim but every sprite, bed number and the title still read clearly, and the peak (1.07) is a lift, not a wash-out.
 * Piecewise-linear between these anchors, in minutes after local midnight; rounded to 0.01 so the value only changes a few times an hour.
 */
export const LIGHT_ANCHORS: ReadonlyArray<readonly [number, number]> = [
  [0, 0.78],
  [300, 0.78], // dawn begins
  [480, 0.94], // morning
  [840, 1.07], // 14:00, the brightest
  [1020, 1.0], // dusk begins
  [1200, 0.86], // night begins
  [1320, 0.78],
  [1440, 0.78],
];

export function lightForMinutes(minutes: number): number {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  for (let i = 1; i < LIGHT_ANCHORS.length; i++) {
    const [m1, l1] = LIGHT_ANCHORS[i]!;
    const [m0, l0] = LIGHT_ANCHORS[i - 1]!;
    if (m <= m1) return Math.round((l0 + ((l1 - l0) * (m - m0)) / (m1 - m0)) * 100) / 100;
  }
  return 0.78;
}

export function lightAt(date: Date, timeZone?: string): number {
  return lightForMinutes(localMinutes(date, timeZone));
}
