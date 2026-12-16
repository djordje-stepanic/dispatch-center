import { Badge, Button, type DataGridColumn } from '@dispatch-center/ui';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../../../common/i18n';
import { dayRangeBounds } from '../model/day-range';
import { incidentCategories, type Incident } from '../model/incident';
import { categoryTone } from './category-tone';
import { PencilIcon } from './icons';
import { TimeRangeFilter } from './time-range-filter';

/** Times are shown in the dispatch center's time zone, the way operators there read them. */
export function useIncidentColumns(
  timeZone: string,
  onEdit: (incident: Incident) => void,
): DataGridColumn<Incident>[] {
  const { t } = useTranslation();
  const locale = useLocale();
  // One formatter for all cells. Creating it per cell is slow.
  const timeFormat = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  });
  // Category is sorted by the label people see, so the order is alphabetical in every language.
  const categoryLabels = Object.fromEntries(
    incidentCategories.map((category) => [category, t(`incidents.categories.${category}`)]),
  );

  return [
    {
      id: 'time',
      label: t('incidents.columns.time'),
      // On a phone the rest of the row scrolls sideways; the time says which call it is.
      pinned: 'start',
      accessor: (incident) => incident.time,
      cell: (incident) => (
        <time dateTime={new Date(incident.time).toISOString()}>
          {timeFormat.format(incident.time)}
        </time>
      ),
      // Whole days on the dispatch center's clock, the same days the cells show.
      filter: {
        type: 'custom',
        render: (field) => <TimeRangeFilter field={field} timeZone={timeZone} />,
        match: (value) => {
          const bounds = dayRangeBounds(value, timeZone);

          return bounds
            ? (incident) => incident.time >= bounds.start && incident.time < bounds.end
            : null;
        },
      },
      // Room for the longest time in Safari, "Dec 12, 2026 at 11:51 PM", which is longer than
      // Chrome's. With less, the pinned column on an iPhone cut off the PM.
      width: '12.5rem',
    },
    {
      id: 'type',
      label: t('incidents.columns.type'),
      accessor: (incident) => incident.title,
      filter: { type: 'text' },
      width: '13.5rem',
    },
    {
      id: 'category',
      label: t('incidents.columns.category'),
      accessor: (incident) => incident.category,
      sortValue: (incident) => categoryLabels[incident.category] ?? null,
      cell: (incident) => (
        <Badge tone={categoryTone[incident.category]}>
          {t(`incidents.categories.${incident.category}`)}
        </Badge>
      ),
      filter: {
        type: 'select',
        options: incidentCategories.map((category) => ({
          value: category,
          label: t(`incidents.categories.${category}`),
        })),
      },
      // Fits the longest label in every language ("Hitna pomoć" in Serbian).
      width: '8rem',
    },
    {
      id: 'address',
      label: t('incidents.columns.address'),
      accessor: (incident) => incident.address,
      filter: { type: 'text' },
      // 97% of the addresses fit; the longest end in "…" and show in full in the edit panel.
      width: '14rem',
    },
    {
      id: 'id',
      label: t('incidents.columns.id'),
      accessor: (incident) => incident.id,
      filter: { type: 'text' },
      width: '7.5rem',
    },
    {
      id: 'actions',
      label: t('incidents.columns.actions'),
      hideLabel: true,
      // Always there: a table of edit buttons with no data next to them makes no sense.
      hideable: false,
      accessor: () => null,
      cell: (incident) => (
        <Button
          variant="ghost"
          iconOnly
          aria-label={t('incidents.edit', { id: incident.id })}
          onClick={() => {
            onEdit(incident);
          }}
        >
          <PencilIcon />
        </Button>
      ),
      sortable: false,
      // Always at hand at the end of the row, like the time at the start.
      pinned: 'end',
      align: 'center',
      width: '3.5rem',
    },
  ];
}
