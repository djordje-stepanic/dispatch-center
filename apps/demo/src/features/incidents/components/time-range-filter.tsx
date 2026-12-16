import { Input, type DataGridFilterField } from '@dispatch-center/ui';
import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../../../common/i18n';
import { zonedDay } from '../model/day-range';

// The range picker comes with React Aria in the date picker download, so the table shows
// without waiting for it. Until it arrives, a plain field of the same size stands in.
const DateRangePicker = lazy(async () => ({
  default: (await import('@dispatch-center/ui/date-time-picker')).DateRangePicker,
}));

/** Days on the dispatch center's clock, up to today. */
export function TimeRangeFilter({
  field,
  timeZone,
}: {
  field: DataGridFilterField;
  timeZone: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  // The calendar offers days up to the day the page opened, on the dispatch center's clock.
  // The zone is read on each render: it arrives with the data, after the first one.
  const [openedAt] = useState(() => Date.now());
  const today = zonedDay(openedAt, timeZone);

  return (
    <Suspense
      fallback={
        <Input
          id={field.id}
          aria-labelledby={field.labelId}
          placeholder={t('incidents.anyDay')}
          value=""
          readOnly
        />
      }
    >
      <DateRangePicker
        id={field.id}
        aria-labelledby={field.labelId}
        value={field.value}
        onChange={field.onChange}
        max={today}
        locale={locale}
        placeholder={t('incidents.anyDay')}
        clearLabel={t('incidents.clearDates')}
      />
    </Suspense>
  );
}
