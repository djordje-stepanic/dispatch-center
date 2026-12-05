import { Button, SidePanel } from '@dispatch-center/ui';
import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { IncidentDraft } from '../model/incident';
import type { IncidentFormValues } from '../model/incident-form';
import { toZonedInput } from '../model/zoned-time';
import type { IncidentsStore } from '../store/incidents-store';
import { IncidentForm } from './incident-form';
import styles from './new-incident.module.css';

const noticeTime = 5000;

export const NewIncident = observer(function NewIncident({ store }: { store: IncidentsStore }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  // A new key for every opening, so the form starts empty and with the current time.
  const [form, setForm] = useState<{ key: number; initial: IncidentFormValues } | null>(null);
  const [notice, setNotice] = useState<{ key: number; text: string } | null>(null);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = setTimeout(() => {
      setNotice(null);
    }, noticeTime);
    return () => {
      clearTimeout(timer);
    };
  }, [notice]);

  function start() {
    setForm({
      key: (form?.key ?? 0) + 1,
      initial: { title: '', time: toZonedInput(Date.now(), store.timeZone), address: '' },
    });
    setOpen(true);
  }

  async function save(draft: IncidentDraft) {
    const incident = await store.add(draft);
    setOpen(false);
    setNotice({
      key: (notice?.key ?? 0) + 1,
      text: t('incidents.added', { title: incident.title }),
    });
  }

  return (
    <>
      {/* The time zone comes with the data, so the form waits for it. */}
      <Button variant="primary" onClick={start} disabled={store.status !== 'ready'}>
        <PlusIcon />
        {t('incidents.new')}
      </Button>
      <SidePanel
        open={open}
        onClose={() => {
          setOpen(false);
        }}
        title={t('incidentForm.newTitle')}
        closeLabel={t('incidentForm.close')}
      >
        {form && (
          <IncidentForm
            key={form.key}
            initial={form.initial}
            timeZone={store.timeZone}
            onSave={save}
            onCancel={() => {
              setOpen(false);
            }}
          />
        )}
      </SidePanel>
      {/* Always in the page, so screen readers announce the message when it appears. */}
      <div className={styles.noticeArea} role="status">
        {notice && (
          <p key={notice.key} className={styles.notice}>
            <CheckIcon />
            {notice.text}
          </p>
        )}
      </div>
    </>
  );
});

const PlusIcon = () => (
  <svg
    className={styles.icon}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M12 5v14M5 12h14" />
  </svg>
);

const CheckIcon = () => (
  <svg
    className={styles.icon}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
