import type { ComponentPropsWithRef } from 'react';
import styles from './button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

// A button with only an icon has no visible text, so TypeScript asks for an aria-label.
export type ButtonProps = ComponentPropsWithRef<'button'> & {
  variant?: ButtonVariant;
} & ({ iconOnly?: false } | { iconOnly: true; 'aria-label': string });

export function Button({
  variant = 'secondary',
  iconOnly = false,
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  const classes = [styles.button, iconOnly && styles.iconOnly, className].filter(Boolean).join(' ');

  // type="button" by default, so a button inside a form never submits it by accident.
  return <button {...props} type={type} className={classes} data-variant={variant} />;
}
