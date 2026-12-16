import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { FormField } from '../form/form';
import { DateTimePicker } from './date-time-picker';

function Picker({
  initial = '2026-12-05T08:30',
  locale,
  max,
  error,
  onChange = () => {},
}: {
  initial?: string;
  locale?: string;
  max?: string;
  error?: string;
  onChange?: (value: string) => void;
}) {
  const [value, setValue] = useState(initial);

  return (
    <FormField label="Time" hint="Dispatch center time" error={error} required group>
      {(control) => (
        <DateTimePicker
          {...control}
          value={value}
          max={max}
          {...(locale && { locale })}
          onChange={(next) => {
            setValue(next);
            onChange(next);
          }}
        />
      )}
    </FormField>
  );
}

describe('DateTimePicker', () => {
  it('shows the time in the format of the language, named by the field label and hint', () => {
    render(<Picker />);

    const group = screen.getByRole('group', { name: 'Time' });

    expect(group).toHaveTextContent(/12\/05\/2026, \W*08:30\W* AM/);
    expect(group).toHaveAccessibleDescription(/Dispatch center time/);
  });

  it('follows the app language, not the browser: Serbian has the day first and 24 hours', () => {
    render(<Picker locale="sr-Latn" initial="2026-12-05T20:30" />);

    expect(screen.getByRole('group', { name: 'Time' })).toHaveTextContent(
      /05\.12\.2026\. \W*20:30/,
    );
  });

  it('changes the value with the keyboard, one part at a time', async () => {
    const onChange = vi.fn();

    render(<Picker onChange={onChange} />);

    const day = screen.getByRole('spinbutton', { name: /day/i });

    await userEvent.click(day);
    await userEvent.keyboard('{ArrowUp}');

    expect(onChange).toHaveBeenLastCalledWith('2026-12-06T08:30');
    // Day, year, hour: typing 2 in the hour can't start a longer number, so it is done.
    await userEvent.keyboard('{ArrowRight}{ArrowRight}2');
    expect(onChange).toHaveBeenLastCalledWith('2026-12-06T02:30');
  });

  it('picks a day from the calendar and keeps the time', async () => {
    const onChange = vi.fn();

    render(<Picker onChange={onChange} max="2026-12-20T00:00" />);

    await userEvent.click(screen.getByRole('button', { name: /calendar/i }));
    const calendar = screen.getByRole('application');

    expect(within(calendar).getByRole('heading')).toHaveTextContent('December 2026');
    await userEvent.click(within(calendar).getByRole('button', { name: /December 3, 2026/ }));

    expect(onChange).toHaveBeenLastCalledWith('2026-12-03T08:30');
    expect(screen.queryByRole('application')).not.toBeInTheDocument();
  });

  it('does not offer days after the latest one', async () => {
    render(<Picker max="2026-12-05T09:00" />);

    await userEvent.click(screen.getByRole('button', { name: /calendar/i }));
    const calendar = screen.getByRole('application');

    expect(within(calendar).getByRole('button', { name: /December 5, 2026/ })).not.toHaveAttribute(
      'aria-disabled',
    );
    expect(within(calendar).getByRole('button', { name: /December 6, 2026/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('opens the calendar inside a modal dialog, where the page behind is inert', async () => {
    render(
      <dialog open>
        <Picker />
      </dialog>,
    );

    await userEvent.click(screen.getByRole('button', { name: /calendar/i }));

    expect(screen.getByRole('application').closest('dialog')).not.toBeNull();
  });

  it('marks every part invalid with the field error, so the form can focus the first one', () => {
    render(<Picker error="Enter a time" />);

    const parts = screen.getAllByRole('spinbutton');

    expect(parts.length).toBeGreaterThan(0);

    for (const part of parts) {
      expect(part).toHaveAttribute('aria-invalid', 'true');
    }
  });
});
