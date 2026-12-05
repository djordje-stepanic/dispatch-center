import { Badge, Button, type BadgeTone, type DataGridColumn } from '@dispatch-center/ui';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../../../common/i18n';
import { incidentCategories, type Incident, type IncidentCategory } from '../model/incident';
import { PencilIcon } from './icons';

const categoryTone: Record<IncidentCategory, BadgeTone> = {
  fire: 'danger',
  hazard: 'warning',
  alarm: 'warning',
  medical: 'info',
  rescue: 'success',
  traffic: 'neutral',
  other: 'neutral',
};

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
      // Safari writes "Dec 5, 2026 at 7:52 AM", a bit longer than Chrome.
      width: '12.5rem',
    },
    {
      id: 'type',
      label: t('incidents.columns.type'),
      accessor: (incident) => incident.title,
      filter: { type: 'text' },
      width: '15rem',
    },
    {
      id: 'category',
      label: t('incidents.columns.category'),
      accessor: (incident) => incident.category,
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
      width: '9rem',
    },
    {
      id: 'address',
      label: t('incidents.columns.address'),
      accessor: (incident) => incident.address,
      filter: { type: 'text' },
      width: '18rem',
    },
    {
      id: 'id',
      label: t('incidents.columns.id'),
      accessor: (incident) => incident.id,
      filter: { type: 'text' },
      width: '9rem',
    },
    {
      id: 'actions',
      label: t('incidents.columns.actions'),
      hideLabel: true,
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
      align: 'end',
      width: '3.5rem',
    },
  ];
}
