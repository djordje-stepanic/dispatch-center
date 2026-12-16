import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

const firstPage = '1–50 of 100,000';
const table = (page: Page) => page.getByRole('table', { name: 'Incidents' });
const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });

async function openFilters(page: Page) {
  // On phones the filters are folded behind a button. Wait for the toolbar before checking,
  // or a slow first render looks like a wide screen.
  await expect(page.getByRole('button', { name: 'Columns' })).toBeVisible();
  // From the start of the name: "Clear filters" has the word too.
  const toggle = page.getByRole('button', { name: /^Filters/ });

  if (await toggle.isVisible()) {
    await toggle.click();
  }
}

// On phones the table and the timeline are tabs. On larger screens both are in view.
async function show(page: Page, view: 'Table' | 'Timeline') {
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const tab = page.getByRole('tab', { name: view });

  if (await tab.isVisible()) {
    await tab.click();
  }
}

// The virtual list moves to its first event a few frames after it shows up. A user can't scroll
// that fast, a test can, so it waits for those frames first.
async function letTheListSettle(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let frames = 0;

        const next = () => {
          frames += 1;

          if (frames > 8) {
            resolve();
          } else {
            requestAnimationFrame(next);
          }
        };

        requestAnimationFrame(next);
      }),
  );
}

// The build has a strict Content Security Policy. Every test fails if the app breaks it.
interface WithViolations {
  cspViolations?: string[];
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      const list = ((window as WithViolations).cspViolations ??= []);

      list.push(`${event.effectiveDirective} ${event.blockedURI}`);
    });
  });
});

test.afterEach(async ({ page }) => {
  const violations = await page.evaluate(() => (window as WithViolations).cspViolations ?? []);

  expect(violations).toEqual([]);
});

test('runs under a Content Security Policy that blocks inline scripts', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(firstPage)).toBeVisible();

  const ran = await page.evaluate(async () => {
    try {
      const script = document.createElement('script');

      script.textContent = 'document.body.dataset.injected = "yes"';
      document.head.append(script);
    } catch {
      // Browsers with Trusted Types refuse the string before the script is added.
    }

    await new Promise((resolve) => setTimeout(resolve, 100));

    return document.body.dataset.injected === 'yes';
  });

  expect(ran).toBe(false);
  // The browser reported it. Clear the list, so the check after the test passes.
  const reported = await page.evaluate(() => {
    const list = (window as WithViolations).cspViolations ?? [];

    (window as WithViolations).cspViolations = [];

    return list.length;
  });

  expect(reported).toBeGreaterThan(0);
});

test('shows the newest incidents first', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByText(firstPage)).toBeVisible();
  await expect(table(page).getByRole('row').nth(1)).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Time' })).toHaveAttribute(
    'aria-sort',
    'descending',
  );
});

test('shows placeholder rows while the data loads', async ({ page }) => {
  await page.route('**/data/incidents.json', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });
  await page.goto('/');

  await expect(table(page)).toHaveAttribute('aria-busy', 'true');
  await expect(page.getByText(firstPage)).toBeVisible();
  await expect(table(page)).not.toHaveAttribute('aria-busy');
});

test('shows an error and loads again on retry', async ({ page }) => {
  let fail = true;

  await page.route('**/data/incidents.json', (route) =>
    fail ? route.fulfill({ status: 500 }) : route.continue(),
  );
  await page.goto('/');

  // Both views show what went wrong, and either one can load the data again.
  await expect(page.getByText("Couldn't load the data.")).toBeVisible();
  await show(page, 'Timeline');
  await expect(timeline(page).getByRole('alert')).toHaveText("Couldn't load the events.");
  fail = false;
  await timeline(page).getByRole('button', { name: 'Try again' }).click();
  await expect(timeline(page).getByRole('heading', { level: 3 }).first()).toBeVisible();
  await show(page, 'Table');
  await expect(page.getByText(firstPage)).toBeVisible();
});

test('moves between pages', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByText('51–100 of 100,000')).toBeVisible();
});

test('jumps to a page typed in the page field', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(firstPage)).toBeVisible();

  const field = page.getByRole('textbox', { name: 'Page' });

  await field.fill('11');
  await field.press('Enter');

  await expect(page.getByText('501–550 of 100,000')).toBeVisible();
  await expect(field).toHaveValue('11');
});

test('keeps a column of data next to the edit buttons', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(firstPage)).toBeVisible();
  await page.getByRole('button', { name: 'Columns' }).click();
  const list = page.getByRole('group', { name: 'Columns' });

  await expect(list.getByRole('checkbox', { name: 'Actions' })).toHaveCount(0);

  for (const name of ['Time', 'Type', 'Category', 'Address']) {
    await list.getByRole('checkbox', { name }).uncheck();
  }

  await expect(list.getByRole('checkbox', { name: 'Incident #' })).toBeDisabled();
  await expect(page.getByRole('columnheader', { name: 'Incident #' })).toBeVisible();
});

test('sorts by a column', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: 'Address' }).click();
  await expect(page.getByRole('columnheader', { name: 'Address' })).toHaveAttribute(
    'aria-sort',
    'ascending',
  );
});

test('filters the rows and clears the filters from the empty view', async ({ page }) => {
  await page.goto('/');
  await openFilters(page);

  await page.getByRole('searchbox', { name: 'Type' }).fill('no such call type');
  await expect(page.getByText('No results match these filters.')).toBeVisible();

  await table(page).getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByText(firstPage)).toBeVisible();
});

test('filters by days picked in a calendar, on the dispatch center clock', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // A day from a link, so the calendar opens in December 2026, the month of the data.
  await page.goto('/?time=2026-12-01/2026-12-01');
  await expect(page.getByText('1–50 of 298')).toBeVisible();
  await openFilters(page);
  await page.getByRole('button', { name: 'Time Dec 1, 2026' }).click();
  const calendar = page.getByRole('application');

  await calendar.getByRole('button', { name: /December 3, 2026/ }).click();
  await calendar.getByRole('button', { name: /December 4, 2026/ }).click();

  await expect(calendar).toBeHidden();
  // 321 and 330 calls on those two days in Seattle, whatever the time zone of the browser.
  await expect(page.getByText('1–50 of 651')).toBeVisible();
  await expect(page).toHaveURL(/\?time=2026-12-03\/2026-12-04$/);

  await expect(page.getByRole('button', { name: /^Time Dec 3\s–\s4, 2026$/ })).toBeFocused();
  await page.getByRole('button', { name: 'Clear dates' }).click();
  await expect(page.getByText(firstPage)).toBeVisible();
});

test('shows the whole time, even the longest one', async ({ page }) => {
  // Late on a day with two digits: "Nov 28, 2026 at 11:58 PM" is the longest in Safari.
  await page.goto('/?time=2026-11-28/2026-11-28');
  await expect(table(page).getByRole('row').nth(1)).toBeVisible();
  const cut = await table(page)
    .locator('td:has(> time)')
    .evaluateAll((cells) =>
      cells.filter((cell) => cell.scrollWidth > cell.clientWidth).map((cell) => cell.textContent),
    );

  expect(cut).toEqual([]);
});

test('keeps filters, sort and page in the URL, so a link or a reload opens the same rows', async ({
  page,
}) => {
  await page.goto('/?category=fire&sort=address&page=3');
  await openFilters(page);

  await expect(page.getByRole('combobox', { name: 'Category' })).toHaveValue('fire');
  await expect(page.getByRole('columnheader', { name: 'Address' })).toHaveAttribute(
    'aria-sort',
    'ascending',
  );
  await expect(page.getByText(/^101–150 of /)).toBeVisible();

  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page).toHaveURL(/page=4/);
  await page.reload();
  await expect(page.getByText(/^151–200 of /)).toBeVisible();
});

test('lets a vertical swipe on the rows scroll the page', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Only phones scroll the page by touch');
  await page.goto('/');

  // Contained overscroll on the vertical axis would stop the page from scrolling.
  await expect(page.getByRole('region', { name: 'Incidents' })).toHaveCSS(
    'overscroll-behavior-y',
    'auto',
  );
});

test('keeps the column headers under the top bar while the page scrolls', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'On larger screens the page fits and only the rows scroll');
  await page.goto('/');
  await expect(page.getByText(firstPage)).toBeVisible();

  // Which column header is right under the top bar, near the left edge of the table.
  const headerUnderBar = (x = 40) =>
    page.evaluate((left) => {
      const bar = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;

      return document.elementFromPoint(left, bar + 12)?.closest('th')?.textContent ?? null;
    }, x);

  await page.evaluate(() => window.scrollTo(0, 1200));
  await expect.poll(headerUnderBar).toBe('Time');

  // Time stays in place when the table scrolls sideways, the other headers follow the rows.
  await page
    .getByRole('region', { name: 'Incidents' })
    .evaluate((region) => region.scrollTo({ left: 400 }));
  await expect.poll(headerUnderBar).toBe('Time');
  await expect.poll(() => headerUnderBar(240)).toBe('Address');

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(headerUnderBar).toBeNull();
});

test('keeps the time in view when the table scrolls sideways', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'On larger screens every column fits');
  await page.goto('/');
  await expect(page.getByText(firstPage)).toBeVisible();
  const region = page.getByRole('region', { name: 'Incidents' });
  const firstRow = table(page).getByRole('row').nth(1);
  const box = await firstRow.boundingBox();
  const cellAt = (x: number) =>
    page.evaluate(
      ({ left, top }) => {
        const cell = document.elementFromPoint(left, top)?.closest('td');

        return cell ? cell.cellIndex : null;
      },
      { left: x, top: (box?.y ?? 0) + (box?.height ?? 0) / 2 },
    );

  await region.evaluate((element) => element.scrollTo({ left: 400 }));

  // The left edge still shows the time, the rest of the row has moved under it.
  await expect.poll(() => cellAt(40)).toBe(0);
  await expect.poll(() => cellAt(240)).toBe(3);
});

// Where the first row is, measured from the bottom of the top bar. Negative means under it.
const firstRowBelowBar = (page: Page) =>
  page.evaluate(() => {
    const bar = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
    const row = document.querySelector('[role="region"] tbody tr')?.getBoundingClientRect();

    return row && row.bottom <= window.innerHeight ? Math.round(row.top - bar) : null;
  });

test('shows the first of the new rows after going to the next page', async ({ page, isMobile }) => {
  await page.goto('/');
  await expect(page.getByText(firstPage)).toBeVisible();

  // Like someone who read to the end of the page: the rows and the page are at the bottom.
  await page
    .getByRole('region', { name: 'Incidents' })
    .evaluate((region) => region.scrollTo({ top: region.scrollHeight }));
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.getByRole('button', { name: 'Next page' }).click();

  await expect(page.getByText('51–100 of 100,000')).toBeVisible();
  await expect.poll(() => firstRowBelowBar(page)).toBeGreaterThanOrEqual(0);

  if (isMobile) {
    // Right under the column headers, not at the top of the page.
    expect(await firstRowBelowBar(page)).toBeLessThan(80);
  }
});

test('shows the first rows after sorting from the header under the top bar', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'On larger screens the page fits and only the rows scroll');
  await page.goto('/');
  await expect(page.getByText(firstPage)).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 1200));

  // The copy under the bar is for pointer users only, so it has no role to find it by.
  const copy = page.locator('[aria-hidden="true"] th button', { hasText: 'Type' });

  await expect(copy).toBeVisible();
  await copy.click();

  await expect(page.getByRole('columnheader', { name: 'Type' })).toHaveAttribute(
    'aria-sort',
    'ascending',
  );
  await expect.poll(() => firstRowBelowBar(page)).toBeGreaterThanOrEqual(0);
  expect(await firstRowBelowBar(page)).toBeLessThan(80);
});

test('edits an incident from its row', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByText(firstPage)).toBeVisible();
  const firstRow = table(page).getByRole('row').nth(1);
  const incidentNumber = (await firstRow.getByRole('cell').nth(4).textContent()) ?? '';

  await firstRow.getByRole('button', { name: `Edit incident ${incidentNumber}` }).click();
  const panel = page.getByRole('dialog', { name: 'Edit incident' });
  const callType = panel.getByRole('textbox', { name: 'Call type' });

  await expect(callType).not.toHaveValue('');
  await callType.fill('Brush Fire');
  const category = panel.getByRole('combobox', { name: 'Category' });

  await expect(category).toHaveValue('fire');
  await category.selectOption('Hazard');
  await panel.getByRole('button', { name: 'Save' }).click();

  await expect(page.getByRole('status')).toHaveText('Incident updated: Brush Fire');
  await expect(panel).toBeHidden();
  // Same time, so the row stays where it was, and nothing was added.
  await expect(firstRow).toContainText('Brush Fire');
  await expect(firstRow).toContainText('Hazard');
  await expect(page.getByText(firstPage)).toBeVisible();
});

test('centers the edit button in its column', async ({ page }) => {
  await page.goto('/');
  const cell = table(page).getByRole('row').nth(1).getByRole('cell').last();
  const button = cell.getByRole('button');

  await expect(button).toBeVisible();

  const [cellBox, buttonBox] = await Promise.all([cell.boundingBox(), button.boundingBox()]);
  const middle = (box: { x: number; width: number } | null) => (box ? box.x + box.width / 2 : 0);

  expect(Math.abs(middle(buttonBox) - middle(cellBox))).toBeLessThan(1);
});

test('puts the page back where it was after the side panel closes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByText(firstPage)).toBeVisible();

  await page.getByRole('button', { name: 'New incident' }).click();
  const panel = page.getByRole('dialog', { name: 'New incident' });

  // What Safari on iOS does when the keyboard opens for the first field.
  await page.evaluate(() => {
    window.scrollTo(0, 600);
  });
  await panel.getByRole('button', { name: 'Cancel' }).click();

  await expect(panel).toBeHidden();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('adds an incident from the side panel', async ({ page, browserName }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByText(firstPage)).toBeVisible();

  await page.getByRole('button', { name: 'New incident' }).click();
  const panel = page.getByRole('dialog', { name: 'New incident' });
  const callType = panel.getByRole('textbox', { name: 'Call type' });

  await expect(callType).toBeFocused();
  // The date picker comes in its own file. Check the form once it is all there.
  await expect(panel.getByRole('group', { name: 'Time' })).toBeVisible();

  // Firefox 159 crashes the tab when axe has read ariaLabelledByElements in the date picker and
  // React then updates the form. Firefox still scans the open picker in the theme tests below.
  if (browserName !== 'firefox') {
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();

    expect(violations).toEqual([]);
  }

  await panel.getByRole('button', { name: 'Save' }).click();
  await expect(panel.getByText('Enter the call type')).toBeVisible();
  await expect(callType).toBeFocused();

  await callType.fill('Car Fire');
  await expect(panel.getByRole('combobox', { name: 'Category' })).toHaveValue('fire');
  await panel.getByRole('button', { name: 'Save' }).click();

  await expect(page.getByRole('status')).toHaveText('Incident added: Car Fire');
  await expect(panel).toBeHidden();
  await expect(page.getByText('1–50 of 100,001')).toBeVisible();
  await expect(table(page).getByRole('row').nth(1)).toContainText('Car Fire');
  await show(page, 'Timeline');
  await expect(timeline(page).getByText('Car Fire').first()).toBeVisible();
});

test('keeps an incident older than the timeline in the timeline', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByText(firstPage)).toBeVisible();
  await page.getByRole('button', { name: 'New incident' }).click();
  const panel = page.getByRole('dialog', { name: 'New incident' });

  // A year back is far past the newest 10,000 events.
  const year = panel.getByRole('group', { name: 'Time' }).getByRole('spinbutton', { name: /year/ });

  await year.focus();
  await page.keyboard.press('ArrowDown');
  await panel.getByRole('textbox', { name: 'Call type' }).fill('Car Fire');
  await panel.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('status')).toHaveText('Incident added: Car Fire');

  await show(page, 'Timeline');
  // The list measures the real heights while it scrolls, so the end can move. Scroll again
  // until the last day is in view.
  await expect(async () => {
    await timeline(page)
      .locator('[data-virtuoso-scroller]')
      .evaluate((list) => list.scrollTo({ top: list.scrollHeight }));
    await expect(timeline(page).getByText('Car Fire')).toBeVisible({ timeout: 500 });
    await expect(timeline(page).getByRole('heading', { level: 3, name: /2025/ })).toBeVisible({
      timeout: 500,
    });
  }).toPass();
});

test.describe('in Seattle', () => {
  // The calendar's "today" is the browser's, and the form offers days up to now in Seattle.
  // From midnight here to midnight there (CI runs in UTC) they are different days, so the
  // browser is put in Seattle, like a dispatcher's.
  test.use({ timezoneId: 'America/Los_Angeles' });

  test('picks the day from a calendar and types the time', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.getByText(firstPage)).toBeVisible();
    await page.getByRole('button', { name: 'New incident' }).click();
    const panel = page.getByRole('dialog', { name: 'New incident' });
    const time = panel.getByRole('group', { name: 'Time' });
    const now = await time.textContent();

    await time.getByRole('button', { name: 'Calendar' }).click();
    const calendar = page.getByRole('application');

    await expect(calendar).toBeVisible();
    // Today has focus, and the days after it are not offered.
    const today = calendar.getByRole('button', { name: /^Today/ });

    await expect(today).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');

    await expect(calendar).toBeHidden();
    await expect(time).not.toHaveText(now ?? '');
    await time.getByRole('spinbutton', { name: /hour/ }).fill('9');
    await panel.getByRole('textbox', { name: 'Call type' }).fill('Car Fire');
    await panel.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('status')).toHaveText('Incident added: Car Fire');
  });
});

test('shows the newest 10,000 events by day and renders only the visible ones', async ({
  page,
}) => {
  await page.goto('/');
  await show(page, 'Timeline');
  await expect(page.getByText('The newest 10,000 events, by day')).toBeVisible();
  const days = timeline(page).getByRole('heading', { level: 3 });

  await expect(days.first()).toHaveText(/ \d+ events?$/);

  // The oldest day is at the end of the list.
  await letTheListSettle(page);
  await timeline(page)
    .locator('[data-virtuoso-scroller]')
    .evaluate((list) => list.scrollTo({ top: list.scrollHeight }));
  await expect(days.first()).toHaveText(/^\w+day, November \d+ /);
  expect(await timeline(page).locator('time').count()).toBeLessThan(60);
});

test('shows the table and the timeline as tabs on phones', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Larger screens show both at once');
  await page.goto('/');
  await expect(page.getByText(firstPage)).toBeVisible();
  await expect(timeline(page)).toBeHidden();

  // The table keeps its page while the timeline is open.
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByText('51–100 of 100,000')).toBeVisible();
  await page.getByRole('tab', { name: 'Timeline' }).click();
  await expect(timeline(page).getByRole('heading', { level: 3 }).first()).toBeVisible();
  await expect(table(page)).toBeHidden();
  await page.getByRole('tab', { name: 'Table' }).click();
  await expect(page.getByText('51–100 of 100,000')).toBeVisible();
});

test('lines up the timeline with the table when they sit side by side', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'On phones they are tabs.');
  await page.goto('/');
  await expect(page.getByText(firstPage)).toBeVisible();

  const box = async (locator: Locator) => (await locator.boundingBox()) ?? { y: 0, height: 0 };
  const header = await box(table(page).locator('thead tr').last());
  const row = await box(table(page).getByRole('row').nth(1));
  const day = await box(timeline(page).getByRole('heading', { level: 3 }).first());
  const event = await box(timeline(page).getByRole('button').first());

  // The first day starts where the column headers start and has the same height.
  expect(Math.abs(day.y - header.y)).toBeLessThan(1);
  expect(Math.abs(day.height - header.height)).toBeLessThan(1);
  // An event is one and a half rows, so their lines meet every third row.
  expect(Math.abs(event.height - row.height * 1.5)).toBeLessThan(1);
});

test('tells a screen reader which day and which event has focus', async ({ page }) => {
  await page.goto('/');
  await show(page, 'Timeline');
  await expect(timeline(page).getByRole('heading', { level: 3 }).first()).toBeVisible();
  const live = timeline(page).locator('[aria-live="polite"]');

  await timeline(page).locator('[data-virtuoso-scroller]').focus();
  // The day name depends on today's date, so only the shape is checked.
  await expect(live).toHaveText(/^.+, [\d,]+ events?, 1 of [\d,]+$/);
  await page.keyboard.press('ArrowDown');
  await expect(live).toHaveText(/^2 of [\d,]+$/);
  await page.keyboard.press('End');
  await expect(live).toHaveText(/^\w+day, November \d+, [\d,]+ events?, ([\d,]+) of \1$/);
});

test('moves through the timeline with the keyboard and opens an event', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await show(page, 'Timeline');
  const days = timeline(page).getByRole('heading', { level: 3 });

  await expect(days.first()).toBeVisible();
  const focused = timeline(page).locator(':focus');

  // Tab lands on the list, the list hands the focus to the newest event.
  await letTheListSettle(page);
  await timeline(page).locator('[data-virtuoso-scroller]').focus();
  await expect(focused).toHaveAttribute('data-timeline-index', '0');

  // End is 10,000 events away: the list scrolls there first, then the event gets focus.
  await page.keyboard.press('End');
  await expect(focused).toHaveAttribute('data-timeline-index', '9999');
  await expect(days.first()).toHaveText(/^\w+day, November \d+ /);
  await page.keyboard.press('Home');
  await expect(focused).toHaveAttribute('data-timeline-index', '0');
  await page.keyboard.press('ArrowDown');
  await expect(focused).toHaveAttribute('data-timeline-index', '1');

  // Right goes to the first event of the next day, and that day shows at the top.
  const [firstDay = '', size = '0'] =
    /^(.+) (\d+) events?$/.exec((await days.first().textContent()) ?? '')?.slice(1) ?? [];

  await page.keyboard.press('ArrowRight');
  await expect(focused).toHaveAttribute('data-timeline-index', size);
  await expect(days.first()).not.toHaveText(new RegExp(`^${firstDay} `));
  await expect(focused).toBeInViewport();

  const callType = (await focused.locator('p').first().textContent()) ?? '';

  await page.keyboard.press('Enter');
  const panel = page.getByRole('dialog', { name: 'Edit incident' });

  await expect(panel.getByRole('textbox', { name: 'Call type' })).toHaveValue(callType);
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(focused).toContainText(callType);
});

test('switches the language and the brand, and keeps them after a reload', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByText(firstPage)).toBeVisible();

  await page.getByRole('button', { name: 'Language: English' }).click();
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();

  expect(violations).toEqual([]);
  await page.getByRole('menuitemradio', { name: 'Srpski' }).click();
  await page.getByRole('button', { name: 'Demo podešavanja' }).click();
  const brandMenu = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();

  expect(brandMenu.violations).toEqual([]);
  await page.getByRole('menuitemradio', { name: 'Northgate Fire & Rescue' }).click();
  await expect(page.getByRole('menu')).toBeHidden();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Incidenti');
  await expect(page.getByText('1–50 od 100.000')).toBeVisible();
  await expect(page).toHaveTitle('Northgate Fire & Rescue');

  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Incidenti');
  await expect(page.locator('html')).toHaveAttribute('lang', 'sr-Latn');
  await expect(page.locator('html')).toHaveAttribute('data-brand', 'northgate');
  await expect(page).toHaveTitle('Northgate Fire & Rescue');
  // The brand's own colors must pass too.
  const northgate = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();

  expect(northgate.violations).toEqual([]);
});

for (const theme of ['light', 'dark'] as const) {
  test(`has no accessibility violations axe can find (${theme} theme)`, async ({ page }) => {
    // No motion: axe would measure the colors halfway through a fade-in.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.getByText(firstPage)).toBeVisible();

    // The app starts light and remembers the user's choice.
    if (theme === 'dark') {
      await page.getByRole('button', { name: 'Switch to dark theme' }).click();
      await expect(page.locator('html')).toHaveAttribute('data-color-scheme', 'dark');
    }

    const scan = async () => {
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();

      expect(violations).toEqual([]);
    };

    await scan();
    // On phones the timeline is in its own tab, so it gets its own check.
    const tab = page.getByRole('tab', { name: 'Timeline' });

    if (await tab.isVisible()) {
      await tab.click();
      await expect(timeline(page).getByRole('heading', { level: 3 }).first()).toBeVisible();
      await scan();
    }

    // The date picker draws its own calendar, so its colors are checked in both themes too.
    await page.getByRole('button', { name: 'New incident' }).click();
    await page
      .getByRole('dialog', { name: 'New incident' })
      .getByRole('button', { name: 'Calendar' })
      .click();
    await expect(page.getByRole('application')).toBeVisible();
    await scan();
  });
}
