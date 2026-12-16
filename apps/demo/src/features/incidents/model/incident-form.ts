import type { IncidentCategory, IncidentDraft } from './incident';
import { fromZonedInput } from './zoned-time';

/** What the inputs hold. Text only, so the inputs stay controlled while the user types. */
export interface IncidentFormValues {
  title: string;
  category: IncidentCategory;
  /** "YYYY-MM-DDTHH:mm" in the dispatch center's time zone. */
  time: string;
  address: string;
}

export type IncidentFormError = 'required' | 'tooLong' | 'invalid' | 'future';

// The category comes from a list, so it can't be wrong.
type CheckedField = Exclude<keyof IncidentFormValues, 'category'>;

export type IncidentFormErrors = Partial<Record<CheckedField, IncidentFormError | undefined>>;

export const maxTitleLength = 80;
export const maxAddressLength = 120;
// A call can be logged a little ahead of the clock of the device that shows it.
const clockSkew = 60_000;

export function validateIncidentForm(
  values: IncidentFormValues,
  timeZone: string,
  now: number,
): { errors: IncidentFormErrors; draft: IncidentDraft | null } {
  const title = values.title.trim();
  const address = values.address.trim();
  const time = fromZonedInput(values.time, timeZone);

  const errors: IncidentFormErrors = {
    title: title === '' ? 'required' : title.length > maxTitleLength ? 'tooLong' : undefined,
    time:
      values.time === ''
        ? 'required'
        : time === null || time < Date.UTC(2000, 0, 1)
          ? 'invalid'
          : time > now + clockSkew
            ? 'future'
            : undefined,
    address: address.length > maxAddressLength ? 'tooLong' : undefined,
  };

  const valid = !Object.values(errors).some(Boolean);

  return {
    errors,
    draft: valid && time !== null ? { title, category: values.category, address, time } : null,
  };
}
