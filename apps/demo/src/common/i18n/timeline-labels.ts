import type { TimelineLabels } from '@dispatch-center/ui';
import { useTranslation } from 'react-i18next';

// The timeline's texts in the current language.
export function useTimelineLabels(): TimelineLabels {
  const { t } = useTranslation();

  return {
    today: t('timeline.today'),
    yesterday: t('timeline.yesterday'),
    count: (count) => t('timeline.count', { count }),
    position: (position, count) => t('timeline.position', { position, count }),
    loading: t('timeline.loading'),
    loadError: t('timeline.loadError'),
    retry: t('timeline.retry'),
    empty: t('timeline.empty'),
  };
}
