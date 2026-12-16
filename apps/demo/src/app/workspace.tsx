import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useMediaQuery } from '../common/media';
import styles from './app.module.css';

const views = ['table', 'timeline'] as const;

type View = (typeof views)[number];

// The same width where app.module.css stops stacking the panels on a phone.
const phoneQuery = '(width < 48rem)';

interface WorkspaceProps {
  table: ReactNode;
  timeline: ReactNode;
}

// Side by side or stacked on larger screens. A phone has room for one, so there they are tabs.
export function Workspace({ table, timeline }: WorkspaceProps) {
  const { t } = useTranslation();
  const tabs = useMediaQuery(phoneQuery);
  const [view, setView] = useState<View>('table');
  const id = useId();
  const tabId = (name: View) => `${id}-${name}-tab`;
  const panelId = (name: View) => `${id}-${name}`;

  // Arrows, Home and End move between the tabs and show the panel at once.
  function handleKeyDown(event: KeyboardEvent) {
    const index = views.indexOf(view);
    const next = {
      ArrowLeft: views[(index - 1 + views.length) % views.length],
      ArrowRight: views[(index + 1) % views.length],
      Home: views[0],
      End: views[views.length - 1],
    }[event.key];

    if (next === undefined) {
      return;
    }

    event.preventDefault();
    setView(next);
    document.getElementById(tabId(next))?.focus();
  }

  // Both panels stay mounted, so the page, the filters and the place in the timeline
  // are still there after a switch.
  function panel(name: View, content: ReactNode) {
    return (
      <div
        className={styles.panel}
        {...(tabs && {
          role: 'tabpanel',
          id: panelId(name),
          'aria-labelledby': tabId(name),
          hidden: view !== name,
        })}
      >
        {content}
      </div>
    );
  }

  return (
    <div className={styles.workspace}>
      {tabs && (
        <div className={styles.tabs} role="tablist" aria-label={t('app.views.label')}>
          {views.map((name) => (
            <button
              key={name}
              className={styles.tab}
              type="button"
              role="tab"
              id={tabId(name)}
              aria-controls={panelId(name)}
              aria-selected={view === name}
              tabIndex={view === name ? 0 : -1}
              onClick={() => {
                setView(name);
              }}
              onKeyDown={handleKeyDown}
            >
              {t(`app.views.${name}`)}
            </button>
          ))}
        </div>
      )}
      {panel('table', table)}
      {panel('timeline', timeline)}
    </div>
  );
}
