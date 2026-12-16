# Dispatch Center

A React component library (DataGrid, Timeline, Form) and a demo app that uses it with 100,000 real 911 calls from Seattle. It works on desktop, tablet and phone.

**Live demo:** https://djordje-stepanic.github.io/dispatch-center/

![Incident table filtered to two days, and the timeline, on desktop](docs/desktop.webp)

<p>
  <img src="docs/iphone.webp" width="300" alt="The table on an iPhone, filtered to two days">
  &nbsp;
  <img src="docs/android.webp" width="300" alt="The timeline on Android, in the second brand and the dark theme">
</p>

## Run it

You need Node 26 and pnpm 12.

```bash
pnpm install
pnpm dev     # http://localhost:5173
pnpm check   # types, lint, format, unit tests, module boundaries, unused code
pnpm e2e     # Playwright on the production build (first time: pnpm exec playwright install)
```

## What's inside

```
packages/ui   the component library: DataGrid, Timeline, Form, SidePanel, DateTimePicker
apps/demo     the app: data, state, translations, brands
e2e           end-to-end tests
scripts       pnpm fetch-data downloads a fresh snapshot
```

- **DataGrid:** sorting, pagination with a field to jump to a page, a filter on every column (the time as a range of days picked in a calendar, on the dispatch center's clock), a column picker that always keeps a column of data, and loading, empty and error states with retry. Filters, sort and page are in the URL, so a link or a reload opens the same rows. Where the filters don't fit in one row (a phone, a tablet, or a laptop with the timeline beside the table) they fold into a button, and on a phone the table scrolls sideways with the time and the edit column pinned.
- **Timeline:** the newest 10,000 events grouped by day, in a virtual list. An older incident you add or edit stays in it too, so a saved incident is always in both views. Up and down move by event, left and right by day, Home and End jump to the ends. A screen reader hears the day once and then "12 of 83".
- **Form:** add and edit an incident in a side panel. Errors show next to the fields, are read with them, and focus goes to the first one. If saving fails after the panel was closed, a message says so.

The library has its own [README](packages/ui/README.md) with an example for each component.

The data is [Seattle Real Time Fire 911 Calls](https://data.seattle.gov/d/kzjm-xkqj) (public domain), saved on Dec 5, 2026. A mock API shaped like REST (`GET`, `POST`, `PUT /incidents`) serves it with a short delay, so the loading states are real.

![Edit form with its calendar open, in the second brand and the dark theme](docs/desktop-dark-form.webp)

## Decisions

- **No UI kit.** The components are built on native elements (`<table>`, `<dialog>`, `<select>`), so they stay small and accessible. The date picker is the exception: it uses React Aria, because `datetime-local` looks different in every browser and doesn't follow the app language. It is a separate file, not part of the first load: it downloads alongside the data, so the form and the time filter have it ready when they open.
- **The library has no state of its own.** Components get data and callbacks through props, and text comes from the app. React is a peer dependency, so the package can be shared between apps or microfrontends. `pnpm --filter @dispatch-center/ui build` makes the package: JavaScript, types and CSS. Inside this repo the demo uses the source.
- **MobX in the app** (store, model and api layers): only the parts that read changed data render again.
- **React Compiler** memoizes the components. `useMemo` is written by hand in one place: the grid sorts in its own memo, so paging and typing in a filter don't sort 100,000 rows again. The compiler runs on Babel 7, because under Babel 8 it skipped some components without a word; now a component it can't compile fails the build. Components wrapped in MobX `observer` are left to MobX.
- **Virtual list for the timeline** (react-virtuoso), with sticky day headers. The grid pages instead, as the task asks.
- **Brands and themes are CSS variables.** A brand is one file with its colors, font, shapes and name; a brand with its own typeface also brings the font files. Light and dark themes pass AA contrast. Brand and language come from `config.json` at runtime, so one build can serve every customer.
- **English and Serbian.** Serbian is there to show that plural rules, dates and numbers follow the language. A new language is a JSON file and one entry in the list of languages; the type check then asks for its name, flag and translations. The date picker keeps only the languages listed in the Vite config, so the new one goes there too.
- **Times in the dispatch center's time zone** (Seattle), not the browser's. Everyone on a shift sees the same time.
- **Security:** a strict Content Security Policy with Trusted Types, no inline scripts and no `innerHTML`. External links open in a new tab and say so.

## Quality

- 251 unit and component tests (Vitest, Testing Library) and end-to-end tests in Chrome, Firefox, Safari, iPhone and Pixel, with axe checks in both themes.
- Checked by hand with real taps on the iOS Simulator (Safari), an Android emulator (Chrome) and a real phone.
- GitHub Actions runs everything on each push and deploys the demo to GitHub Pages.

## Performance

Production build in Chrome, measured with the Performance API on a laptop:

|                                   | Normal CPU | CPU 4× slower |
| --------------------------------- | ---------- | ------------- |
| Largest Contentful Paint          | 100 ms     | 272 ms        |
| Sort 100,000 rows by time         | 64 ms      | 120 ms        |
| Sort 100,000 rows by address      | 152 ms     | 488 ms        |
| Next page, also on a sorted table | 24 ms      | 32 ms         |
| Open the form                     | 48 ms      | 96 ms         |

Each number is the median of five runs: for a click, the time until the next frame is painted. The Largest Contentful Paint is the page with placeholder rows: the mock API waits 400 ms on purpose, so the rows come at about half a second. Addresses are compared with the rules of the language (`Intl.Collator`), which is why they take longer than times. A key press in a filter doesn't sort again, it only filters.

The first load is about 148 KB of JavaScript (gzip). The date pickers (65 KB) are a separate file that downloads alongside the data. The data is stored by column: 4.5 MB, 1.2 MB over the network.

## With a real backend

- Only the API layer would change. With much more data, sorting, filtering and paging would move to the server. The grid is already controlled for that: the app gets every change of filters, sort and page (`onViewChange`), today to keep them in the URL, then to ask the server.
- New incidents could be pushed live from the server. The store already adds an incident in time order, so each message becomes one call.
- Edits would carry a version, so two people can't overwrite each other's changes.
- Errors already go through one function, `reportError`. That is where Application Insights or Sentry would plug in.
