import type { BadgeTone } from '@dispatch-center/ui';
import type { IncidentCategory } from '../model/incident';

// One color per category, the same in the table and in the timeline.
export const categoryTone: Record<IncidentCategory, BadgeTone> = {
  fire: 'danger',
  hazard: 'warning',
  alarm: 'warning',
  medical: 'info',
  rescue: 'success',
  traffic: 'neutral',
  other: 'neutral',
};
