# Dispatch Center

A React component library (DataGrid, Timeline, Form) and a demo app that uses it with 100,000 real 911 calls from Seattle. It works on desktop, tablet and phone.

**Live demo:** https://djordje-stepanic.github.io/dispatch-center/

![Incident table and timeline on desktop](docs/desktop.webp)

<p>
  <img src="docs/iphone.webp" width="300" alt="The table on an iPhone">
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

- **DataGrid:** sorting, pagination, a filter on every column except the time, a column picker, and loading, empty and error states with retry. On a phone the filters fold into a button and the table scrolls sideways with the edit column pinned.
- **Timeline:** the newest 10,000 events grouped by day, in a virtual list. An older incident you add or edit stays in it too, so a saved incident is always in both views. Up and down move by event, left and right by day, Home and End jump to the ends. A screen reader hears the day once and then "12 of 83".
- **Form:** add and edit an incident in a side panel. Errors show next to the fields, are read with them, and focus goes to the first one.

The library has its own [README](packages/ui/README.md) with an example for each component.

The data is [Seattle Real Time Fire 911 Calls](https://data.seattle.gov/d/kzjm-xkqj) (public domain), saved on Dec 5, 2026. A mock API shaped like REST (`GET`, `POST`, `PUT /incidents`) serves it with a short delay, so the loading states are real.

![Edit form in the second brand and the dark theme](docs/desktop-dark-form.webp)

## Decisions

- **No UI kit.** The components are built on native elements (`<table>`, `<dialog>`, `<select>`), so they stay small and accessible. The date picker is the exception: it uses React Aria, because `datetime-local` looks different in every browser and doesn't follow the app language. It loads only when the form opens.
- **The library has no state of its own.** Components get data and callbacks through props, and text comes from the app. React is a peer dependency, so the package can be shared between apps or microfrontends. `pnpm --filter @dispatch-center/ui build` makes the package: JavaScript, types and one CSS file. Inside this repo the demo uses the source.
- **MobX in the app** (store, model and api layers): only the parts that read changed data render again.
- **Virtual list for the timeline** (react-virtuoso), with sticky day headers. The grid pages instead, as the task asks.
- **Brands and themes are CSS variables.** A brand is one file with colors, font and name. Light and dark themes pass AA contrast. Brand and language come from `config.json` at runtime, so one build can serve every customer.
- **English and Serbian.** Serbian is there to show that plural rules, dates and numbers follow the language. A new language is a JSON file and one entry in the list of languages; the type check then asks for its name, flag and translations.
- **Times in the dispatch center's time zone** (Seattle), not the browser's. Everyone on a shift sees the same time.
- **Security:** a strict Content Security Policy with Trusted Types, no inline scripts and no `innerHTML`. External links open in a new tab and say so.

## Quality

- 214 unit and component tests (Vitest, Testing Library) and end-to-end tests in Chrome, Firefox, Safari, iPhone and Pixel, with axe checks in both themes.
- Checked by hand with real taps on the iOS Simulator (Safari), an Android emulator (Chrome) and a real phone.
- GitHub Actions runs everything on each push and deploys the demo to GitHub Pages.

## Performance

Production build in Chrome, measured with the Performance API on a laptop:

|                          | Normal CPU | CPU 4× slower |
| ------------------------ | ---------- | ------------- |
| Largest Contentful Paint | 152 ms     | 296 ms        |
| Sort 100,000 rows        | 80 ms      | 152 ms        |
| Next page                | 40 ms      | 88 ms         |
| Open the form            | 72 ms      | 160 ms        |

The first load is about 145 KB of JavaScript (gzip). The date picker adds 60 KB when the form opens. The data is stored by column: 4.5 MB, 1.2 MB over the network.

## With a real backend

- Only the API layer would change. With much more data, sorting, filtering and paging would move to the server, and the grid would only report what the user picked.
- New incidents could be pushed live from the server. The store already adds an incident in time order, so each message becomes one call.
- Edits would carry a version, so two people can't overwrite each other's changes.
- Errors already go through one function, `reportError`. That is where Application Insights or Sentry would plug in.
