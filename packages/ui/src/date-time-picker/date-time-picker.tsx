import { parseDateTime, type CalendarDateTime } from '@internationalized/date';
import { useRef } from 'react';
import { UNSAFE_PortalProvider } from 'react-aria';
import {
  Button,
  Calendar,
  CalendarCell,
  CalendarGrid,
  DateInput,
  DatePicker,
  DateSegment,
  Dialog,
  Group,
  Heading,
  I18nProvider,
  Popover,
} from 'react-aria-components';
import fieldStyles from '../field/field.module.css';
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from '../icons';
import styles from './date-time-picker.module.css';

// From FormField: the id and the label, hint and error that describe the picker.
interface Labelling {
  id?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string | undefined;
}

export interface DateTimePickerProps extends Labelling {
  /** Wall-clock time as "YYYY-MM-DDTHH:mm", or an empty string. */
  value: string;
  onChange: (value: string) => void;
  /** The latest day the calendar offers, in the same format. Later days are disabled. */
  max?: string | undefined;
  /** Language of the field and the calendar, for example "sr-Latn". */
  locale?: string;
  'aria-invalid'?: true | undefined;
  'aria-required'?: true | undefined;
}

// React Aria's className also takes a function, so it can't be undefined like on plain elements.
const {
  picker = '',
  group = '',
  input = '',
  segment = '',
  open = '',
  popover = '',
  dialog = '',
  calendar = '',
  header = '',
  nav = '',
  heading = '',
  grid = '',
  cell = '',
} = styles;

function parse(value: string | undefined): CalendarDateTime | null {
  try {
    return value ? parseDateTime(value) : null;
  } catch {
    return null;
  }
}

// The browser's date picker can't follow the app language or the brand, so this one is built on
// React Aria: day, month, year, hour and minute in the order and format of the locale, typed or
// picked from a calendar, with the keyboard and screen reader support of the WAI-ARIA patterns.
export function DateTimePicker({
  value,
  onChange,
  max,
  locale = 'en',
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  'aria-required': required,
  ...labelling
}: DateTimePickerProps) {
  const groupRef = useRef<HTMLDivElement>(null);

  return (
    <I18nProvider locale={locale}>
      {/* Inside a modal <dialog> the rest of the page is inert, so the calendar opens there. */}
      <UNSAFE_PortalProvider
        getContainer={() => groupRef.current?.closest('dialog') ?? document.body}
      >
        <DatePicker
          {...labelling}
          {...(describedBy && { 'aria-describedby': describedBy })}
          value={parse(value)}
          onChange={(next) => {
            onChange(next ? next.toString().slice(0, 16) : '');
          }}
          granularity="minute"
          shouldForceLeadingZeros
          isInvalid={Boolean(invalid)}
          isRequired={Boolean(required)}
          validationBehavior="aria"
          className={picker}
        >
          <Group ref={groupRef} className={[fieldStyles.control, group].join(' ')}>
            <DateInput className={input}>
              {(part) => <DateSegment segment={part} className={segment} />}
            </DateInput>
            <Button className={open}>
              <CalendarIcon />
            </Button>
          </Group>
          <Popover className={popover} placement="bottom end" offset={4}>
            <Dialog className={dialog}>
              {/* Only the date: the time is typed, like in Google Calendar. */}
              <Calendar className={calendar} maxValue={parse(max)}>
                <header className={header}>
                  <Button slot="previous" className={nav}>
                    <ChevronLeftIcon />
                  </Button>
                  <Heading className={heading} />
                  <Button slot="next" className={nav}>
                    <ChevronRightIcon />
                  </Button>
                </header>
                <CalendarGrid className={grid}>
                  {(date) => <CalendarCell date={date} className={cell} />}
                </CalendarGrid>
              </Calendar>
            </Dialog>
          </Popover>
        </DatePicker>
      </UNSAFE_PortalProvider>
    </I18nProvider>
  );
}
