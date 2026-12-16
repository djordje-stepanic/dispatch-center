import { Button, SidePanel } from '@dispatch-center/ui';
import { observer } from 'mobx-react-lite';
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { categorize, type Incident, type IncidentDraft } from '../model/incident';
import type { IncidentFormValues } from '../model/incident-form';
import { toZonedInput } from '../model/zoned-time';
import type { IncidentsStore } from '../store/incidents-store';
import { AlertIcon, CheckIcon, PlusIcon } from './icons';
import { IncidentForm, preloadDateTimePicker } from './incident-form';
import styles from './incident-editor.module.css';

const noticeTime = 5000;

interface Editor {
  create: () => void;
  edit: (incident: Incident) => void;
}

const EditorContext = createContext<Editor | null>(null);

/** Opens the incident panel from anywhere inside IncidentEditor, like a table row. */
export function useIncidentEditor() {
  const editor = use(EditorContext);

  if (!editor) {
    throw new Error('useIncidentEditor() needs an <IncidentEditor> around it');
  }

  return editor;
}

interface OpenForm {
  key: number;
  /** null for a new incident. */
  id: string | null;
  initial: IncidentFormValues;
}

// One panel for adding and editing, so both have the same form, checks and messages.
export const IncidentEditor = observer(function IncidentEditor({
  store,
  children,
}: {
  store: IncidentsStore;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  // A new key for every opening, so the form starts from the right values.
  const [form, setForm] = useState<OpenForm | null>(null);
  const lastKey = useRef(0);
  // Key of the form on screen, null while the panel is closed.
  const openKey = useRef<number | null>(null);
  const [notice, setNotice] = useState<{
    key: number;
    text: string;
    tone: 'done' | 'failed';
  } | null>(null);

  useEffect(() => {
    void preloadDateTimePicker();
  }, []);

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

  function openForm(id: string | null, initial: IncidentFormValues) {
    lastKey.current += 1;
    setForm({ key: lastKey.current, id, initial });
    openKey.current = lastKey.current;
    setOpen(true);
  }

  function close() {
    openKey.current = null;
    setOpen(false);
  }

  function showNotice(tone: 'done' | 'failed', text: string) {
    setNotice((previous) => ({ key: (previous?.key ?? 0) + 1, text, tone }));
  }

  const editor: Editor = {
    create: () => {
      openForm(null, {
        title: '',
        category: categorize(''),
        time: toZonedInput(Date.now(), store.timeZone),
        address: '',
      });
    },
    edit: (incident) => {
      openForm(incident.id, {
        title: incident.title,
        category: incident.category,
        time: toZonedInput(incident.time, store.timeZone),
        address: incident.address,
      });
    },
  };

  async function save({ key, id }: OpenForm, draft: IncidentDraft) {
    let incident: Incident;

    try {
      incident = id === null ? await store.add(draft) : await store.update(id, draft);
    } catch (error) {
      // The form shows the error next to its buttons, but only while it is on screen.
      // If the user closed it while it saved, the message goes where everyone sees it.
      if (openKey.current !== key) {
        showNotice('failed', t('incidents.saveFailed', { title: draft.title }));
      }

      throw error;
    }

    // The user may have closed this form and opened another one while it saved.
    if (key === lastKey.current) {
      close();
    }

    showNotice(
      'done',
      t(id === null ? 'incidents.added' : 'incidents.updated', { title: incident.title }),
    );
  }

  return (
    <EditorContext value={editor}>
      {children}
      <SidePanel
        open={open}
        onClose={close}
        title={form?.id ? t('incidentForm.editTitle') : t('incidentForm.newTitle')}
        closeLabel={t('incidentForm.close')}
      >
        {form && (
          <IncidentForm
            key={form.key}
            initial={form.initial}
            timeZone={store.timeZone}
            onSave={(draft) => save(form, draft)}
            onCancel={close}
          />
        )}
      </SidePanel>
      {/* Always in the page, so screen readers announce the message when it appears. */}
      <div className={styles.noticeArea} role="status">
        {notice && (
          <p key={notice.key} className={styles.notice} data-tone={notice.tone}>
            {notice.tone === 'done' ? <CheckIcon /> : <AlertIcon />}
            {notice.text}
          </p>
        )}
      </div>
    </EditorContext>
  );
});

export const NewIncidentButton = observer(function NewIncidentButton({
  store,
}: {
  store: IncidentsStore;
}) {
  const { t } = useTranslation();
  const editor = useIncidentEditor();

  return (
    // The time zone comes with the data, so the form waits for it.
    <Button variant="primary" onClick={editor.create} disabled={store.status !== 'ready'}>
      <PlusIcon />
      {t('incidents.new')}
    </Button>
  );
});
