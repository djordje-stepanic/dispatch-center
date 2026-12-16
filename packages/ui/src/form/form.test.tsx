import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../button/button';
import { Input } from '../field/field';
import { Form, FormField } from './form';

interface Values {
  name: string;
  email: string;
}

type Errors = Partial<Record<keyof Values, string | undefined>>;

function validate(values: Values): Errors {
  return {
    name: values.name ? undefined : 'Enter a name',
    email: values.email.includes('@') ? undefined : 'Enter an email address',
  };
}

// Errors show after the first submit and then follow what the user types.
function ContactForm({ onSave }: { onSave: (values: Values) => void }) {
  const [values, setValues] = useState<Values>({ name: '', email: '' });
  const [submitted, setSubmitted] = useState(false);
  const errors: Errors = submitted ? validate(values) : {};

  return (
    <Form
      aria-label="Contact"
      onSubmit={() => {
        setSubmitted(true);
        const valid = !Object.values(validate(values)).some(Boolean);

        if (valid) {
          onSave(values);
        }

        return valid;
      }}
    >
      <FormField label="Name" error={errors.name} required>
        {(control) => (
          <Input
            {...control}
            value={values.name}
            onChange={(event) => setValues({ ...values, name: event.target.value })}
          />
        )}
      </FormField>
      <FormField label="Email" hint="We only use it to reply." error={errors.email} required>
        {(control) => (
          <Input
            {...control}
            type="email"
            value={values.email}
            onChange={(event) => setValues({ ...values, email: event.target.value })}
          />
        )}
      </FormField>
      <Button type="submit">Save</Button>
    </Form>
  );
}

describe('Form', () => {
  it('connects each field to its label and hint', () => {
    render(<ContactForm onSave={vi.fn()} />);

    const email = screen.getByRole('textbox', { name: 'Email' });

    expect(email).toHaveAccessibleDescription('We only use it to reply.');
    expect(email).toBeRequired();
    expect(email).not.toBeInvalid();
  });

  it('shows no errors before the first submit', async () => {
    render(<ContactForm onSave={vi.fn()} />);

    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Ana');
    expect(screen.queryByText('Enter an email address')).not.toBeInTheDocument();
  });

  it('shows the errors and moves focus to the first invalid field', async () => {
    const onSave = vi.fn();

    render(<ContactForm onSave={onSave} />);

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    const name = screen.getByRole('textbox', { name: 'Name' });

    expect(name).toHaveFocus();
    expect(name).toBeInvalid();
    expect(name).toHaveAccessibleDescription('Enter a name');
    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAccessibleDescription(
      'We only use it to reply. Enter an email address',
    );
    expect(onSave).not.toHaveBeenCalled();
  });

  it('focuses the first invalid field in the page order', async () => {
    render(<ContactForm onSave={vi.fn()} />);

    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Ana');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveFocus();
  });

  it('clears an error as soon as the field is fixed', async () => {
    render(<ContactForm onSave={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Ana');

    expect(screen.queryByText('Enter a name')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Name' })).not.toBeInvalid();
  });

  it('saves valid values with Enter', async () => {
    const onSave = vi.fn();

    render(<ContactForm onSave={onSave} />);

    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Ana');
    await userEvent.type(screen.getByRole('textbox', { name: 'Email' }), 'ana@example.com{Enter}');

    expect(onSave).toHaveBeenCalledWith({ name: 'Ana', email: 'ana@example.com' });
  });

  it('names a native control with <label for> and a group with aria-labelledby', () => {
    render(
      <>
        <FormField label="Name">{(control) => <Input {...control} />}</FormField>
        <FormField label="Time" group>
          {(control) => (
            <div role="group" {...control}>
              <Input aria-label="Hour" />
            </div>
          )}
        </FormField>
      </>,
    );

    const name = screen.getByRole('textbox', { name: 'Name' });

    expect(name).not.toHaveAttribute('aria-labelledby');
    expect(screen.getByRole('group', { name: 'Time' })).toBeInTheDocument();
    expect(screen.getByText('Time').tagName).toBe('SPAN');
  });
});
