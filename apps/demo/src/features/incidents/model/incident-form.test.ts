import { describe, expect, it } from 'vitest';
import { validateIncidentForm } from './incident-form';

const seattle = 'America/Los_Angeles';
const now = Date.UTC(2026, 11, 5, 20, 0); // 12:00 in Seattle

const valid = {
  title: ' Car Fire ',
  category: 'fire',
  time: '2026-12-05T08:30',
  address: ' 306 6th Ave S ',
} as const;

describe('validateIncidentForm', () => {
  it('turns valid values into a trimmed draft in UTC', () => {
    expect(validateIncidentForm(valid, seattle, now)).toEqual({
      errors: { title: undefined, time: undefined, address: undefined },
      draft: {
        title: 'Car Fire',
        category: 'fire',
        address: '306 6th Ave S',
        time: Date.UTC(2026, 11, 5, 16, 30),
      },
    });
  });

  it('needs a title and a time, the address is optional', () => {
    const { errors, draft } = validateIncidentForm(
      { ...valid, title: '   ', time: '', address: '' },
      seattle,
      now,
    );

    expect(errors).toEqual({ title: 'required', time: 'required', address: undefined });
    expect(draft).toBeNull();
  });

  it('rejects a time that does not exist or is too old', () => {
    expect(
      validateIncidentForm({ ...valid, time: '2026-02-30T10:00' }, seattle, now).errors.time,
    ).toBe('invalid');
    expect(
      validateIncidentForm({ ...valid, time: '1999-06-30T23:00' }, seattle, now).errors.time,
    ).toBe('invalid');
  });

  it('rejects a time in the future, with a minute of slack for the clock', () => {
    expect(
      validateIncidentForm({ ...valid, time: '2026-12-05T12:01' }, seattle, now).errors.time,
    ).toBe(undefined);
    expect(
      validateIncidentForm({ ...valid, time: '2026-12-05T12:05' }, seattle, now).errors.time,
    ).toBe('future');
  });

  it('limits the length of the texts', () => {
    const { errors } = validateIncidentForm(
      { ...valid, title: 'x'.repeat(81), address: 'y'.repeat(121) },
      seattle,
      now,
    );

    expect(errors).toMatchObject({ title: 'tooLong', address: 'tooLong' });
  });
});
