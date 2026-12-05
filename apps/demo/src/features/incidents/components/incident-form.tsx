import { Button, Form, FormField, Input } from '@dispatch-center/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../../../common/i18n';
import type { IncidentDraft } from '../model/incident';
import {
  maxAddressLength,
  maxTitleLength,
  validateIncidentForm,
  type IncidentFormError,
  type IncidentFormValues,
} from '../model/incident-form';
import { fromZonedInput } from '../model/zoned-time';
import styles from './incident-form.module.css';

interface IncidentFormProps {
  initial: IncidentFormValues;
  /** The dispatch center's time zone. The time field shows and reads its wall clock. */
  timeZone: string;
  /** Rejects when the server fails; the form then stays open with the values. */
  onSave: (draft: IncidentDraft) => Promise<void>;
  onCancel: () => void;
}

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
  // Errors show after the first save and then follow the typing. "now" is fixed at that save.
  const [checkedAt, setCheckedAt] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const errors = checkedAt === null ? {} : validateIncidentForm(values, timeZone, checkedAt).errors;
  const messages: Record<keyof IncidentFormValues, Messages> = {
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
  const errorFor = (field: keyof IncidentFormValues) => {
    const error = errors[field];
    return error && messages[field][error];
  };
  // While the time field is empty, name the zone for the time the form started with.
  const zoneTime = fromZonedInput(values.time, timeZone) ?? fromZonedInput(initial.time, timeZone);
  const zone = zoneName(timeZone, locale, zoneTime ?? 0);

  function change(field: keyof IncidentFormValues, value: string) {
    setValues({ ...values, [field]: value });
  }

  async function save(draft: IncidentDraft) {
    setSaving(true);
    setSaveFailed(false);
    try {
      await onSave(draft);
    } catch {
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
    <Form onSubmit={submit}>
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
            onChange={(event) => change('title', event.target.value)}
            autoComplete="off"
            enterKeyHint="next"
          />
        )}
      </FormField>
      <FormField
        label={t('incidentForm.time')}
        hint={t('incidentForm.timeHint', { zone })}
        error={errorFor('time')}
        required
      >
        {(control) => (
          <Input
            {...control}
            type="datetime-local"
            value={values.time}
            onChange={(event) => change('time', event.target.value)}
          />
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
