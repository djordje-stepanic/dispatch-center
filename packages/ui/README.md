# @dispatch-center/ui

The component library of Dispatch Center: DataGrid, Timeline, Form, SidePanel and DateTimePicker, plus the small parts they are built from (Button, Badge, Input, Select).

## Rules

- **No state of its own.** Data comes in through props and changes go out through callbacks. The app decides where state lives (MobX in the demo, anything else works too).
- **No language of its own.** Every text a component shows comes from the app in a `labels` prop, so the app's i18n stays the only one.
- **React is a peer dependency.** The app brings React, so there is one copy, even with several apps or microfrontends on a page.
- **Styling through CSS variables.** Components use `--dc-*` tokens, and a brand changes the tokens, not the components.

## Setup

Load the tokens once, before the app's own CSS:

```ts
import '@dispatch-center/ui/tokens.css';
```

The tokens have light and dark values (`light-dark()`), so the components follow `color-scheme` on the page.

The components take the font of the page. To use the brand font, set it once in the app:

```css
body {
  font-family: var(--dc-font-sans);
}
```

## Build

```bash
pnpm --filter @dispatch-center/ui build
```

This writes `dist`: JavaScript with React Compiler already applied, type declarations, `style.css` and `tokens.css`. React, React Aria and react-virtuoso stay out of the bundle. React is a peer dependency, so there is always one copy; React Aria and react-virtuoso are regular dependencies, so the package manager installs them once when the app uses the same versions. `pnpm pack` uses `dist`, while the demo in this repo imports the source and needs no build step.

The package is `private`, so it can't go to the public npm by mistake. To share it between teams, it would go to a private registry, such as Azure Artifacts: remove `private` and set `publishConfig.registry`.

An app that installs the package also loads the component styles once:

```ts
import '@dispatch-center/ui/tokens.css';
import '@dispatch-center/ui/style.css';
```

## DataGrid

Client-side paging, sorting and filtering for large lists. Only one page is in the DOM, so 100,000 rows cost about the same as 50.

```tsx
import { DataGrid, type DataGridColumn } from '@dispatch-center/ui';

const columns: DataGridColumn<Incident>[] = [
  {
    id: 'time',
    label: 'Time',
    accessor: (incident) => incident.time,
    cell: (incident) => timeFormat.format(incident.time),
    pinned: 'start',
  },
  {
    id: 'type',
    label: 'Call type',
    accessor: (incident) => incident.title,
    filter: { type: 'text' },
  },
  {
    id: 'category',
    label: 'Category',
    accessor: (incident) => incident.category,
    // Sorted by the label people read, not by the code.
    sortValue: (incident) => categoryLabels[incident.category],
    filter: { type: 'select', options: categoryOptions },
  },
];

<DataGrid
  rows={incidents}
  columns={columns}
  label="Incidents"
  labels={gridLabels}
  locale="en"
  defaultSort={{ columnId: 'time', direction: 'descending' }}
  status={status}
  onRetry={reload}
/>;
```

- `accessor` gives the raw value (string, number or null). Sorting and filtering use it; `cell` only changes what is shown.
- The rows are sorted once and kept until `rows`, the sort or `locale` change, so paging and typing in a filter don't sort again. Keep `columns` stable between renders (React Compiler does that for a hook that builds them); a new array each render means a new sort each render.
- `status` is `'loading'`, `'error'` or `'ready'`. The grid shows placeholder rows, an error with "Try again", or an empty state.
- Columns can be hidden by default (`hidden: true`) and shown again from the column picker. At least one column of data always stays. A column of row buttons sets `hideable: false`: it is always shown and is not in the picker, so the table never ends up with buttons and no data.
- Besides the arrows, a page field ("Page [11] of 2,000") goes straight to a page. It moves on Enter or when the field loses focus, not on every key, and keeps the number in range.
- `pinned` keeps a column in view while the table scrolls sideways on a small screen.
- A filter is `text`, `select` or `custom`. A custom filter draws its own field and gets the value as text; `match` is called once per value and returns the test for a row, so 100,000 rows are not parsed 100,000 times. The demo uses it for a range of days on the dispatch center's clock.
- Without `view`, the grid keeps filters, sort and page itself. With `view` and `onViewChange` the app owns them (controlled), for example to keep them in the URL or to send them to a server. Every change comes as one whole view.

## Timeline

Events grouped by day in a virtual list, with sticky day headings.

```tsx
import { Timeline } from '@dispatch-center/ui';

<Timeline
  items={events}
  getKey={(event) => event.id}
  getTime={(event) => event.time}
  renderItem={(event) => <EventCard event={event} />}
  onSelect={openEvent}
  label="Timeline"
  labels={timelineLabels}
  locale="en"
  timeZone="America/Los_Angeles"
/>;
```

- `items` must be sorted by time. Each run of events from the same day becomes one group, in one pass.
- `timeZone` decides where a day starts. Without it, the viewer's zone is used.
- Keyboard: Up and Down move by event, Left and Right by day, Home and End to the ends, Enter or Space calls `onSelect`. The list is one Tab stop.
- A screen reader hears the day when focus comes into it, then only "3 of 128".

## Form and FormField

`Form` turns off the browser's own messages and, when `onSubmit` returns `false`, moves focus to the first field with an error. `FormField` connects a control to its label, hint and error.

```tsx
import { Button, Form, FormField, Input } from '@dispatch-center/ui';

<Form onSubmit={submit}>
  <FormField label="Call type" hint="As the caller described it" error={errors.title} required>
    {(control) => (
      <Input {...control} value={title} onChange={(event) => setTitle(event.target.value)} />
    )}
  </FormField>
  <Button type="submit" variant="primary">
    Save
  </Button>
</Form>;
```

- `submit` validates, saves if it can, and returns whether the values were valid.
- The error sits between the label and the control and is read together with the control.
- For a control made of several inputs, like the date picker, pass `group` to `FormField`.

## SidePanel

A panel on the side (a sheet from the bottom on phones), built on the native modal `<dialog>`. The browser keeps focus inside and gives it back to the button that opened it.

```tsx
<SidePanel open={open} onClose={() => setOpen(false)} title="New incident" closeLabel="Close">
  <IncidentForm />
</SidePanel>
```

Escape, the close button and a tap outside all call `onClose`, so the app decides when the panel closes.

## DateTimePicker

A date and time field with a calendar, in the app's language. It brings React Aria, so it has its own entry and can be loaded only when a form opens:

```tsx
const DateTimePicker = lazy(async () => ({
  default: (await import('@dispatch-center/ui/date-time-picker')).DateTimePicker,
}));

<FormField label="Time" error={errors.time} required group>
  {(control) => (
    <DateTimePicker {...control} value={time} onChange={setTime} max={now} locale="sr-Latn" />
  )}
</FormField>;
```

The value is a wall-clock time, `"2026-12-05T08:30"`, so the app decides the time zone.

The same entry has `DateRangePicker` for filters: a field-sized button with the days in the app's language ("Dec 1 – 5, 2026"), a calendar where two taps pick the first and the last day, and a button that clears it. The value is two days, `"2026-12-01/2026-12-05"`, an ISO 8601 interval that fits in a URL.

React Aria ships texts for more than 30 languages. With `@react-aria/optimize-locales-plugin` the app keeps only its own, as the demo does: both pickers are then about 65 KB gzip, about 17 KB less.

## Brands

A brand overrides tokens on the root element. Everything else stays the same:

```css
:root {
  --dc-color-accent: light-dark(#0b6e4f, #4cc9a0);
  --dc-font-sans: 'Inter', system-ui, sans-serif;
  --dc-control-radius: 0.25rem;
}
```

## Tests

The components have tests next to them (Vitest, Testing Library). They check behavior through roles and names, the way a user or a screen reader finds things.
