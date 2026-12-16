import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button } from '../button/button';
import { CloseIcon } from '../icons';
import styles from './side-panel.module.css';

export interface SidePanelProps {
  open: boolean;
  /** Escape, the close button and a tap outside the panel all ask the app to close it. */
  onClose: () => void;
  title: string;
  closeLabel: string;
  children: ReactNode;
}

// A native modal <dialog>: the browser traps focus, makes the page behind it inert
// and returns focus to the button that opened it.
export function SidePanel({ open, onClose, title, closeLabel, children }: SidePanelProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  // Where the page was when the panel opened.
  const pageScrollRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    // The app decides when the panel closes, so it can finish an animation or keep it open.
    function cancel(event: Event) {
      event.preventDefault();
      onCloseRef.current();
    }

    // A click on the dialog itself is a click on the backdrop: the content fills the dialog.
    function clickOutside(event: MouseEvent) {
      if (event.target === dialog) {
        onCloseRef.current();
      }
    }

    // The browser can still close the dialog on its own, e.g. a second Escape in Chrome.
    function closed() {
      onCloseRef.current();
      // Safari on iOS scrolls the page behind the panel to the focused field when the keyboard
      // opens. Put the page back, so the user sees the same rows as before.
      const { x, y } = pageScrollRef.current;

      if (window.scrollX !== x || window.scrollY !== y) {
        window.scrollTo({ left: x, top: y, behavior: 'instant' });
      }
    }

    dialog.addEventListener('cancel', cancel);
    dialog.addEventListener('click', clickOutside);
    dialog.addEventListener('close', closed);

    return () => {
      dialog.removeEventListener('cancel', cancel);
      dialog.removeEventListener('click', clickOutside);
      dialog.removeEventListener('close', closed);
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (open) {
      delete dialog.dataset.closing;

      if (!dialog.open) {
        pageScrollRef.current = { x: window.scrollX, y: window.scrollY };
        dialog.showModal();
        // Start in the content, e.g. the first form field, not on the close button.
        bodyRef.current?.querySelector<HTMLElement>('input, select, textarea')?.focus();
      }

      return;
    }

    if (!dialog.open) {
      return;
    }

    // Let the panel slide out before it leaves the screen.
    dialog.dataset.closing = '';
    let current = true;

    void Promise.allSettled(dialog.getAnimations().map((animation) => animation.finished)).then(
      () => {
        if (current) {
          delete dialog.dataset.closing;
          dialog.close();
        }
      },
    );

    return () => {
      current = false;
    };
  }, [open]);

  // Phones: the sheet stays above the on-screen keyboard. Safari on iOS doesn't resize the page
  // for the keyboard, it only makes the visible part (the visual viewport) smaller.
  useEffect(() => {
    const dialog = dialogRef.current;
    const viewport = window.visualViewport;

    if (!open || !dialog || !viewport) {
      return;
    }

    function update() {
      if (!dialog || !viewport) {
        return;
      }

      const covered = window.innerHeight - viewport.height - viewport.offsetTop;

      dialog.style.setProperty('--dc-keyboard-inset', `${String(Math.max(0, covered))}px`);
      dialog.style.setProperty('--dc-visible-height', `${String(viewport.height)}px`);
    }

    // Safari scrolls to a focused input, but not to other focusable parts, like the date
    // picker's segments. Bring the focused part back into view once the sheet has moved.
    function keepFocusInView() {
      update();
      requestAnimationFrame(() => {
        const focused = document.activeElement;

        if (focused && bodyRef.current?.contains(focused)) {
          focused.scrollIntoView({ block: 'nearest' });
        }
      });
    }

    update();
    viewport.addEventListener('resize', keepFocusInView);
    viewport.addEventListener('scroll', update);

    return () => {
      viewport.removeEventListener('resize', keepFocusInView);
      viewport.removeEventListener('scroll', update);
    };
  }, [open]);

  return (
    <dialog ref={dialogRef} className={styles.panel} aria-labelledby={titleId}>
      <div className={styles.inner}>
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <Button variant="ghost" iconOnly aria-label={closeLabel} onClick={onClose}>
            <CloseIcon />
          </Button>
        </header>
        <div ref={bodyRef} className={styles.body}>
          {children}
        </div>
      </div>
    </dialog>
  );
}
