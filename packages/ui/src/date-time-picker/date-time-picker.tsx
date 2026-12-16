import {
  parseDate,
  parseDateTime,
  type CalendarDate,
  type CalendarDateTime,
} from '@internationalized/date';
import { useRef, useState } from 'react';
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
  DialogTrigger,
  Group,
  Heading,
  I18nProvider,
  Popover,
  RangeCalendar,
} from 'react-aria-components';
import fieldStyles from '../field/field.module.css';
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon, CloseIcon } from '../icons';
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
  rangeField = '',
  rangeButton = '',
  rangeText = '',
  rangeCalendar = '',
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

export interface DateRangePickerProps {
  /** For the button, so a label can point to it with htmlFor. */
  id?: string | undefined;
  /** The field label. The button reads it first, then the days: "Time, Dec 1 – 5, 2026". */
  'aria-labelledby': string;
  /** Two days as "YYYY-MM-DD/YYYY-MM-DD" (an ISO 8601 interval), or an empty string. */
  value: string;
  onChange: (value: string) => void;
  /** Shown while no days are picked, e.g. "Any day". */
  placeholder: string;
  /** Name of the button that empties the field. */
  clearLabel: string;
  /** The latest day the calendar offers, "YYYY-MM-DD". */
  max?: string | undefined;
  locale?: string;
}

function parseDay(value: string | undefined): CalendarDate | null {
  try {
    return value ? parseDate(value) : null;
  } catch {
    return null;
  }
}

function parseRange(value: string) {
  const [start, end] = value.split('/').map(parseDay);

  return start && end && start.compare(end) <= 0 ? { start, end } : null;
}

// For filters, where a row of fields has little room: a field-sized button with the picked days,
// "Dec 1 – 5, 2026" in the order and words of the language, and a calendar where two taps pick
// the first and the last day. The calendar is React Aria's, so arrows, Page Up/Down and Enter work.
export function DateRangePicker({
  id,
  'aria-labelledby': labelledBy,
  value,
  onChange,
  placeholder,
  clearLabel,
  max,
  locale = 'en',
}: DateRangePickerProps) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const selected = parseRange(value);
  // Days without a time, so UTC keeps them from moving to the day before.
  const text =
    selected &&
    new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).formatRange(
      selected.start.toDate('UTC'),
      selected.end.toDate('UTC'),
    );
  const buttonId = id ?? `${labelledBy}-days`;

  return (
    <I18nProvider locale={locale}>
      <div className={[fieldStyles.control, group, rangeField].join(' ')}>
        <DialogTrigger isOpen={calendarOpen} onOpenChange={setCalendarOpen}>
          <Button
            ref={triggerRef}
            id={buttonId}
            aria-labelledby={`${labelledBy} ${buttonId}`}
            className={rangeButton}
          >
            <span className={rangeText} data-placeholder={text ? undefined : true}>
              {text ?? placeholder}
            </span>
            <CalendarIcon />
          </Button>
          <Popover className={popover} placement="bottom start" offset={4}>
            <Dialog className={dialog} aria-labelledby={labelledBy}>
              <RangeCalendar
                className={[calendar, rangeCalendar].join(' ')}
                value={selected}
                maxValue={parseDay(max)}
                onChange={(next) => {
                  onChange(`${next.start.toString()}/${next.end.toString()}`);
                  setCalendarOpen(false);
                }}
              >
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
              </RangeCalendar>
            </Dialog>
          </Popover>
        </DialogTrigger>
        {selected && (
          <Button
            className={open}
            aria-label={clearLabel}
            onPress={() => {
              onChange('');
              // This button goes away, so focus moves to the field instead of the page.
              triggerRef.current?.focus();
            }}
          >
            <CloseIcon />
          </Button>
        )}
      </div>
    </I18nProvider>
  );
}
