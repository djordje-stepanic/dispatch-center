import type { ComponentPropsWithRef } from 'react';
import styles from './button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant;
  /** Square button with only an icon. Needs an aria-label. */
  iconOnly?: boolean;
}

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
