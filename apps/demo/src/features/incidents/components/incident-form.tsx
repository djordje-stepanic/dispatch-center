import { Button, Form, FormField, Input, Select } from '@dispatch-center/ui';
import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { reportError } from '../../../common/errors';
import { useLocale } from '../../../common/i18n';
import {
  categorize,
  incidentCategories,
  type IncidentCategory,
  type IncidentDraft,
} from '../model/incident';
import {
  maxAddressLength,
  maxTitleLength,
  validateIncidentForm,
  type IncidentFormError,
  type IncidentFormErrors,
  type IncidentFormValues,
} from '../model/incident-form';
import { fromZonedInput, toZonedInput } from '../model/zoned-time';
import styles from './incident-form.module.css';

interface IncidentFormProps {
  initial: IncidentFormValues;
  /** The dispatch center's time zone. The time field shows and reads its wall clock. */
  timeZone: string;
  /** Rejects when the server fails; the form then stays open with the values. */
  onSave: (draft: IncidentDraft) => Promise<void>;
  onCancel: () => void;
}

// The date picker brings React Aria (about 60 KB), so it is not in the first download.
// The editor starts loading it once the page is up, before anyone opens the form.
export const preloadDateTimePicker = () => import('@dispatch-center/ui/date-time-picker');
const DateTimePicker = lazy(async () => ({
  default: (await preloadDateTimePicker()).DateTimePicker,
}));

type Messages = Partial<Record<IncidentFormError, string>>;

// "Pacific Standard Time" or "Pacific Daylight Time", for the time the user entered.
function zoneName(timeZone: string, locale: string, time: number) {
  return new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: 'long' })
    .formatToParts(time)
    .find((part) => part.type === 'timeZoneName')?.value;
}

export function IncidentForm({ initial, timeZone, onSave, onCancel }: IncidentFormProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [values, setValues] = useState(initial);
  // The category follows the call type until the user picks one.
  const [categoryPicked, setCategoryPicked] = useState(
    initial.category !== categorize(initial.title),
  );
  // Errors show after the first save and then follow the typing. "now" is fixed at that save.
  const [checkedAt, setCheckedAt] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  // The calendar offers days up to the time the form opened, in the dispatch center's zone.
  const [openedAt] = useState(() => toZonedInput(Date.now(), timeZone));
  const [saveFailed, setSaveFailed] = useState(false);

  const errors = checkedAt === null ? {} : validateIncidentForm(values, timeZone, checkedAt).errors;
  const messages: Record<keyof IncidentFormErrors, Messages> = {
    title: {
      required: t('incidentForm.errors.titleRequired'),
      tooLong: t('incidentForm.errors.tooLong', { max: maxTitleLength }),
    },
    time: {
      required: t('incidentForm.errors.timeRequired'),
      invalid: t('incidentForm.errors.timeInvalid'),
      future: t('incidentForm.errors.timeFuture'),
    },
    address: { tooLong: t('incidentForm.errors.tooLong', { max: maxAddressLength }) },
  };

  const errorFor = (field: keyof IncidentFormErrors) => {
    const error = errors[field];

    return error && messages[field][error];
  };

  // While the time field is empty, name the zone for the time the form started with.
  const zoneTime = fromZonedInput(values.time, timeZone) ?? fromZonedInput(initial.time, timeZone);
  const zone = zoneName(timeZone, locale, zoneTime ?? 0);

  function change(field: 'time' | 'address', value: string) {
    setValues({ ...values, [field]: value });
  }

  function changeTitle(title: string) {
    setValues({ ...values, title, category: categoryPicked ? values.category : categorize(title) });
  }

  function changeCategory(category: IncidentCategory) {
    setCategoryPicked(true);
    setValues({ ...values, category });
  }

  async function save(draft: IncidentDraft) {
    setSaving(true);
    setSaveFailed(false);

    try {
      await onSave(draft);
    } catch (error) {
      reportError(error, 'save incident');
      setSaveFailed(true);
      setSaving(false);
    }
  }

  function submit() {
    const now = Date.now();

    setCheckedAt(now);
    const { draft } = validateIncidentForm(values, timeZone, now);

    if (draft && !saving) {
      void save(draft);
    }

    return draft !== null;
  }

  return (
    <Form onSubmit={submit} className={styles.form}>
      <FormField
        label={t('incidentForm.title')}
        hint={t('incidentForm.titleHint')}
        error={errorFor('title')}
        required
      >
        {(control) => (
          <Input
            {...control}
            value={values.title}
            onChange={(event) => {
              changeTitle(event.target.value);
            }}
            autoComplete="off"
            enterKeyHint="next"
          />
        )}
      </FormField>
      <FormField label={t('incidentForm.category')} hint={t('incidentForm.categoryHint')}>
        {(control) => (
          <Select
            {...control}
            value={values.category}
            onChange={(event) => {
              changeCategory(event.target.value as IncidentCategory);
            }}
          >
            {incidentCategories.map((category) => (
              <option key={category} value={category}>
                {t(`incidents.categories.${category}`)}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormField
        label={t('incidentForm.time')}
        hint={t('incidentForm.timeHint', { zone })}
        error={errorFor('time')}
        required
        group
      >
        {(control) => (
          // Same size as the picker, for the moment it may still be loading.
          <Suspense fallback={<Input {...control} readOnly />}>
            <DateTimePicker
              {...control}
              locale={locale}
              value={values.time}
              max={openedAt}
              onChange={(time) => {
                change('time', time);
              }}
            />
          </Suspense>
        )}
      </FormField>
      <FormField label={t('incidentForm.address')} error={errorFor('address')}>
        {(control) => (
          <Input
            {...control}
            value={values.address}
            onChange={(event) => change('address', event.target.value)}
            autoComplete="off"
            enterKeyHint="done"
          />
        )}
      </FormField>
      {saveFailed && (
        <p className={styles.saveError} role="alert">
          {t('incidentForm.saveError')}
        </p>
      )}
      <div className={styles.actions}>
        <Button onClick={onCancel}>{t('incidentForm.cancel')}</Button>
        {/* aria-disabled keeps focus on the button while it saves. */}
        <Button type="submit" variant="primary" aria-disabled={saving || undefined}>
          {saving ? t('incidentForm.saving') : t('incidentForm.save')}
        </Button>
      </div>
    </Form>
  );
}
