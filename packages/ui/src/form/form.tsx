import type { ComponentPropsWithRef, FormEvent, ReactNode } from 'react';
import { useId } from 'react';
import { flushSync } from 'react-dom';
import { AlertIcon } from '../icons';
import styles from './form.module.css';

export interface FormProps extends Omit<ComponentPropsWithRef<'form'>, 'onSubmit' | 'noValidate'> {
  /**
   * Called on submit. Return false when the values are not valid:
   * the form then moves focus to the first field with an error.
   */
  onSubmit: () => boolean;
}

// Our own messages instead of the browser bubbles: they look the same everywhere,
// follow the app language and stay on screen while the user fixes the field.
export function Form({ onSubmit, className, ...props }: FormProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    let valid = true;

    // The errors must be on screen before focus can move to the first one.
    flushSync(() => {
      valid = onSubmit();
    });

    if (!valid) {
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
  }

  return (
    <form
      {...props}
      className={[styles.form, className].filter(Boolean).join(' ')}
      noValidate
      onSubmit={handleSubmit}
    />
  );
}

interface FieldControlProps {
  id: string;
  /** Only for a group: a native control gets its name from <label for>. */
  'aria-labelledby'?: string;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
  'aria-required': true | undefined;
}

export interface FormFieldProps {
  label: string;
  /** Short help under the label, for example the time zone. */
  hint?: string | undefined;
  error?: string | undefined;
  required?: boolean;
  /** The control is a group of inputs, like the date picker, not one native control. */
  group?: boolean;
  /** Gets the props that connect the control to the label, hint and error. */
  children: (control: FieldControlProps) => ReactNode;
  className?: string | undefined;
}

export function FormField({
  label,
  hint,
  error,
  required,
  group,
  children,
  className,
}: FormFieldProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  // Screen readers read the hint and the error when the control gets focus.
  const described = [hint ? hintId : '', error ? errorId : ''].filter(Boolean);
  const describedBy = described.length > 0 ? described.join(' ') : undefined;

  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      {group ? (
        // A group has no single control for <label for>, so it points to this text instead.
        <span id={labelId} className={styles.label}>
          {label}
        </span>
      ) : (
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
      )}
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {/* Between the label and the control, where the eye goes next (GOV.UK pattern). */}
      {error && (
        <p id={errorId} className={styles.error}>
          <AlertIcon />
          {error}
        </p>
      )}
      {children({
        id,
        ...(group && { 'aria-labelledby': labelId }),
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describedBy,
        'aria-required': required || undefined,
      })}
    </div>
  );
}
