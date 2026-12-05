// Order of the category filter: the most common first.
export const incidentCategories = [
  'medical',
  'alarm',
  'fire',
  'traffic',
  'rescue',
  'hazard',
  'other',
] as const;

export type IncidentCategory = (typeof incidentCategories)[number];

export interface Incident {
  id: string;
  /** Call type as the dispatcher entered it, e.g. "Aid Response". */
  title: string;
  category: IncidentCategory;
  address: string;
  /** Unix time in milliseconds (UTC). Plain numbers sort and compare fast on 100k rows. */
  time: number;
  location: { lat: number; lon: number } | null;
}

// Seattle uses 130+ call types. A few categories give a filter and a color that read at a glance.
// The first match wins: "Automatic Medical Alarm" is an alarm, "MVI Medic" is traffic.
const rules: [IncidentCategory, RegExp][] = [
  ['traffic', /\bMVI\b|motor vehicle/i],
  ['alarm', /alarm|\bAFA\d|CO detector/i],
  ['hazard', /haz|gas|spill|odor|wires down|electrical/i],
  ['fire', /fire|burn|stove/i],
  ['rescue', /rescue|elevator|extrication|vessel|marine|water job|confined space/i],
  ['other', /mutual aid/i],
  ['medical', /aid|medic|med resp|acuity|overdose|comed|poison|crisis|\bAMR\b|violence|casualty/i],
];

export function categorize(title: string): IncidentCategory {
  return rules.find(([, pattern]) => pattern.test(title))?.[0] ?? 'other';
}

/** What the user fills in. The server adds the id, the category comes from the title. */
export interface IncidentDraft {
  title: string;
  address: string;
  time: number;
}
