import { test, expect } from '@playwright/test';

test('shows the placeholder page and makes no third-party requests', async ({ page, baseURL }) => {
  const external: string[] = [];
  page.on('request', (req) => {
    if (!req.url().startsWith(baseURL ?? '') && !req.url().startsWith('data:')) {
      external.push(req.url());
    }
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Interpreter Glossary' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(external).toEqual([]);
});
