import { Button } from '@dispatch-center/ui';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import styles from './app.module.css';

interface DropdownProps {
  /** The button's name for screen readers. Must contain any text the button shows. */
  label: string;
  /** What the button shows: an icon, or e.g. a flag and a language. */
  trigger: ReactNode;
  iconOnly?: boolean;
  children: ReactNode;
}

// A button with a small panel under it, like the column list in the table. Escape, a click
// outside or tabbing out closes it.
export function Dropdown({ label, trigger, iconOnly = false, children }: DropdownProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    }
    // Not blur: Safari doesn't focus a button or a radio on click, so blur would fire on
    // every click inside the panel.
    function closeOutside(event: Event) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
    };
  }, [open]);

  return (
    <div ref={root} className={styles.dropdown}>
      <Button
        ref={button}
        variant="ghost"
        iconOnly={iconOnly}
        aria-label={label}
        title={iconOnly ? label : undefined}
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => {
          setOpen(!open);
        }}
      >
        {trigger}
      </Button>
      {open && (
        <div id={`${id}-panel`} className={styles.dropdownPanel}>
          {children}
        </div>
      )}
    </div>
  );
}
