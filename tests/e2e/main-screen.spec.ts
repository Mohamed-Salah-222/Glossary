import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
const dental = readJson<{ en: string; ar_eg: string }[]>('data/terms/dental.json');
const rrScripts = readJson<{ title: string }[]>('data/scripts/rr.json');

async function pickCallType(page: Page, query: string) {
  await page.keyboard.press('Alt+d');
  const input = page.getByRole('combobox', { name: /call type/i });
  await expect(input).toBeFocused();
  await page.keyboard.type(query);
  await page.keyboard.press('Enter');
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Interpreter Glossary' })).toBeVisible();
});

test('picks Dental with Alt+D, "den" and Enter, and shows its terms', async ({ page }) => {
  await pickCallType(page, 'den');
  await expect(page.getByTestId('term-count')).toHaveText(/^Dental · \d+ terms$/);

  const first = dental[0]!;
  const row = page.locator('.term-row').filter({ hasText: first.en }).first();
  await expect(row).toBeVisible();
  await expect(row.locator('[dir="rtl"]')).toHaveText(first.ar_eg);
  await expect(page.getByRole('list', { name: 'Dental terms' }).getByRole('listitem')).toHaveCount(
    Number((await page.getByTestId('term-count').textContent())!.match(/(\d+) terms/)![1]),
  );
});

test('shows the 5 rights & responsibilities script sections in order', async ({ page }) => {
  await pickCallType(page, 'rights');
  await expect(page.getByTestId('term-count')).toContainText(
    'Insurance: rights & responsibilities',
  );
  const sections = page.locator('details.script-section');
  await expect(sections).toHaveCount(5);
  await expect(sections.locator('summary > span.font-semibold')).toHaveText(
    rrScripts.map((c) => c.title),
  );
  for (const s of await sections.all()) await expect(s).toHaveAttribute('open', '');

  // Sections collapse
  await sections.first().locator('summary').click();
  await expect(sections.first()).not.toHaveAttribute('open', '');
});

test('settings survive a reload', async ({ page }) => {
  await pickCallType(page, 'den');

  await page.getByRole('button', { name: /patient dialect/i }).click();
  await page.getByRole('option', { name: /Levantine/ }).click();

  await page.getByText('MSA', { exact: true }).click();

  const bigger = page.getByRole('button', { name: 'Larger text' });
  await bigger.click();
  await bigger.click();

  const divider = page.getByRole('separator', { name: 'Resize panes' });
  await divider.focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowLeft');
  await expect(divider).toHaveAttribute('aria-valuenow', '50');

  await page.reload();

  await expect(page.getByTestId('term-count')).toHaveText(/^Dental · /);
  await expect(page.getByRole('button', { name: /patient dialect/i })).toContainText('Levantine');
  await expect(page.getByRole('radio', { name: 'MSA' })).toBeChecked();
  await expect(page.getByLabel('Text size in pixels')).toHaveText('24px');
  await expect(page.locator('.term-en').first()).toHaveCSS('font-size', '24px');
  await expect(page.getByRole('separator', { name: 'Resize panes' })).toHaveAttribute(
    'aria-valuenow',
    '50',
  );
});

test('drags the divider', async ({ page }) => {
  const divider = page.getByRole('separator', { name: 'Resize panes' });
  const box = (await divider.boundingBox())!;
  const width = page.viewportSize()!.width;
  await page.mouse.move(box.x + box.width / 2, box.y + 100);
  await page.mouse.down();
  await page.mouse.move(width * 0.45, box.y + 100, { steps: 5 });
  await page.mouse.up();
  const now = Number(await divider.getAttribute('aria-valuenow'));
  expect(now).toBeGreaterThanOrEqual(43);
  expect(now).toBeLessThanOrEqual(47);
});

test('stacks the panes under 900px wide', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await expect(page.getByRole('separator', { name: 'Resize panes' })).toBeHidden();
  const terms = (await page.getByRole('region', { name: 'Terms' }).boundingBox())!;
  const lookup = (await page.getByRole('complementary', { name: 'Dialect lookup' }).boundingBox())!;
  expect(lookup.y).toBeGreaterThanOrEqual(terms.y + terms.height - 1);
});

test('Medical (general) renders all 548 rows and scrolls', async ({ page }) => {
  await pickCallType(page, 'medical');
  await expect(page.getByTestId('term-count')).toHaveText('Medical (general) · 548 terms');
  const pane = page.getByRole('region', { name: 'Terms' });
  await pane.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect(page.locator('.term-row').last()).toBeInViewport();
});
