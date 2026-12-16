import { Button } from '@dispatch-center/ui';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import styles from './app.module.css';
import { CheckIcon } from './icons';

interface SelectMenuOption<T extends string> {
  value: T;
  content: ReactNode;
  /** Language of the option's text, so a screen reader reads it right. */
  lang?: string;
}

interface SelectMenuProps<T extends string> {
  /** The button's name for screen readers. Must contain any text the button shows. */
  label: string;
  /** What the button shows: an icon, or e.g. a flag and a language. */
  trigger: ReactNode;
  iconOnly?: boolean;
  /** Shown above the options, and the menu's name. */
  title: string;
  /** A note under the options. */
  hint?: string;
  options: readonly SelectMenuOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

// One choice from a short list, like the language menu on GitHub: a check mark shows the
// current choice. WAI-ARIA menu button pattern, with the options as menuitemradio.
export function SelectMenu<T extends string>({
  label,
  trigger,
  iconOnly = false,
  title,
  hint,
  options,
  value,
  onChange,
}: SelectMenuProps<T>) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  // Arrow up on the button opens the menu at its last option.
  const startAtLast = useRef(false);

  function items() {
    return Array.from(menu.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? []);
  }

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  useEffect(() => {
    if (!open) {
      return;
    }

    const list = items();
    const start = startAtLast.current
      ? list.at(-1)
      : (list.find((item) => item.getAttribute('aria-checked') === 'true') ?? list[0]);

    start?.focus();

    function closeOnEscape(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    }

    // Not blur: Safari doesn't focus a button on click, so blur would fire on every click
    // inside the menu.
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

  function handleButtonKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      startAtLast.current = event.key === 'ArrowUp';
      setOpen(true);
    }
  }

  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const list = items();
    const index = list.findIndex((item) => item === document.activeElement);
    const moves: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowUp: index - 1,
      Home: 0,
      End: list.length - 1,
    };
    const next = moves[event.key];

    if (next === undefined) {
      return;
    }

    event.preventDefault();
    // The arrows wrap around, as in a native menu.
    list[(next + list.length) % list.length]?.focus();
  }

  return (
    <div ref={root} className={styles.dropdown}>
      <Button
        ref={button}
        variant="ghost"
        iconOnly={iconOnly}
        aria-label={label}
        title={iconOnly ? label : undefined}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        onClick={() => {
          startAtLast.current = false;
          setOpen(!open);
        }}
        onKeyDown={handleButtonKeyDown}
      >
        {trigger}
      </Button>
      {open && (
        <div className={styles.dropdownPanel}>
          <p id={`${id}-title`} className={styles.menuTitle}>
            {title}
          </p>
          <div
            ref={menu}
            id={`${id}-menu`}
            role="menu"
            tabIndex={-1}
            aria-labelledby={`${id}-title`}
            aria-describedby={hint ? `${id}-hint` : undefined}
            onKeyDown={handleMenuKeyDown}
          >
            {options.map((option) => {
              const checked = option.value === value;

              return (
                <button
                  key={option.value}
                  type="button"
                  role="menuitemradio"
                  aria-checked={checked}
                  tabIndex={-1}
                  lang={option.lang}
                  className={styles.menuItem}
                  onClick={() => {
                    if (!checked) {
                      onChange(option.value);
                    }

                    close();
                  }}
                >
                  {option.content}
                  <span className={styles.menuCheck}>{checked && <CheckIcon />}</span>
                </button>
              );
            })}
          </div>
          {hint && (
            <p id={`${id}-hint`} className={styles.dropdownHint}>
              {hint}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
