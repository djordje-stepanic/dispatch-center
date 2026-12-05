import type { ComponentPropsWithRef } from 'react';
import { ChevronDownIcon } from '../icons';
import styles from './field.module.css';

// Native controls with one look on every platform. iOS and Android draw them differently by default.

export function Input({ className, ...props }: ComponentPropsWithRef<'input'>) {
  return <input {...props} className={[styles.control, className].filter(Boolean).join(' ')} />;
}

export function Select({ className, ...props }: ComponentPropsWithRef<'select'>) {
  return (
    <span className={[styles.selectWrapper, className].filter(Boolean).join(' ')}>
      <select {...props} className={styles.control} />
      <ChevronDownIcon />
    </span>
  );
}
