import { describe, expect, it } from 'vitest';
import { categorize } from './incident';

describe('categorize', () => {
  it.each([
    ['Aid Response', 'medical'],
    ['Medic Response- Overdose', 'medical'],
    ['Trans to AMR', 'medical'],
    ['Car Fire', 'fire'],
    ['Illegal Burn', 'fire'],
    ['Food On The Stove', 'fire'],
    ['Auto Fire Alarm', 'alarm'],
    ['Automatic Medical Alarm', 'alarm'],
    ['Activated CO Detector', 'alarm'],
    ['MVI - Motor Vehicle Incident', 'traffic'],
    ['MVI Medic', 'traffic'],
    ['Rescue Elevator', 'rescue'],
    ['Water Rescue Response', 'rescue'],
    ['Natural Gas Odor', 'hazard'],
    ['Fuel Spill', 'hazard'],
    ['Mutual Aid- Engine', 'other'],
    ['EVENT - Special Event', 'other'],
  ] as const)('%s is %s', (title, category) => {
    expect(categorize(title)).toBe(category);
  });
});
