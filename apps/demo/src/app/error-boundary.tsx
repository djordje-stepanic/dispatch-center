import { Button } from '@dispatch-center/ui';
import { Component, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './app.module.css';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  failed: boolean;
}

// A bug while rendering shows a message and a way out, not a blank page. The top bar stays.
// Only a class component can catch render errors. React logs the error itself; an error
// tracker would go in createRoot's onCaughtError.
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? <ErrorMessage /> : this.props.children;
  }
}

function ErrorMessage() {
  const { t } = useTranslation();
  return (
    <div className={styles.error} role="alert">
      <h1 className={styles.errorTitle}>{t('app.error.title')}</h1>
      <p className={styles.errorText}>{t('app.error.description')}</p>
      <Button
        variant="primary"
        onClick={() => {
          location.reload();
        }}
      >
        {t('app.error.reload')}
      </Button>
    </div>
  );
}
