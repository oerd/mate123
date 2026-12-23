import { test, expect } from '@playwright/test';

test.describe('Share links', () => {
  test('a preset link starts the right practice and leaves a clean address', async ({ page }) => {
    await page.goto('/s/multi-100');

    const problem = page.locator('.math-problem-container');
    await expect(problem).toContainText('×');
    await expect(page).toHaveURL('/');

    for (let i = 0; i < 5; i++) {
      await page.getByTestId('advance-button').click();
      await expect(problem).toContainText('×');
    }

    await page.reload();
    await expect(problem).toContainText('×');
  });

  test('a link written by hand works, however it was typed', async ({ page }) => {
    await page.goto('/s/Add_Sub-1-20-MAX20-n4.');

    await expect(page.locator('.math-problem-container')).toContainText(/[+-]/);
    await expect(page).toHaveURL('/');
    await expect(page.locator('button[aria-pressed]')).toHaveCount(4);
  });

  test('the settings page shows the preset a link selected and offers the same link back', async ({ page }) => {
    await page.goto('/s/div-100');
    await expect(page).toHaveURL('/');
    await page.getByRole('link').first().click();
    await expect(page).toHaveURL('/settings');

    await expect(page.locator('[data-preset="div-100"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('share-link')).toHaveText('localhost:3000/s/div-100');

    await page.locator('[data-preset="add-sub-50"]').click();
    await expect(page.getByTestId('share-link')).toHaveText('localhost:3000/s/add-sub-50');

    await page.getByTestId('settings-close').getByRole('link').click();
    await expect(page).toHaveURL('/');
    await expect(page.locator('.math-problem-container')).toContainText(/[+-]/);
  });

  test('the settings page shows what a link applied, even after a reload', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/s/multi-6789-n4');
    await expect(page).toHaveURL('/');

    await page.goto('/settings');

    await expect(page.locator('[data-preset="multi-6789"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('button[title="Multiplication"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('button[title="Addition"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByTestId('share-link')).toHaveText('localhost:3000/s/multi-6789-n4');
    expect(errors).toEqual([]);
  });

  test('links shared in the old query format still work', async ({ page }) => {
    await page.goto('/?fm=2&fx=9&sm=2&sx=9&op=multiplication&nr=3&sr=1&rn=10&ra=2&rl=0&cm=numbers');

    await expect(page.locator('.math-problem-container')).toContainText('×');
    await expect(page).toHaveURL('/');
    await expect(page.locator('button[aria-pressed]')).toHaveCount(3);
  });

  test('a mistyped link says so instead of silently practising something else', async ({ page }) => {
    const response = await page.goto('/s/multi-10');

    expect(response?.status()).toBe(404);
    await expect(page.getByTestId('not-found')).toHaveAttribute('data-reason', 'unknownLink');
    await page.getByTestId('not-found').getByRole('link').click();
    await expect(page).toHaveURL('/');
    await expect(page.locator('.math-problem-container')).toBeVisible();
  });

  test('the root of the site is not a link namespace', async ({ page }) => {
    await page.goto('/s/div-100');
    await expect(page.locator('.math-problem-container')).toContainText('÷');

    const response = await page.goto('/multi-100');

    expect(response?.status()).toBe(404);
    await expect(page.getByTestId('not-found')).toHaveAttribute('data-reason', 'pageNotFound');
    await page.getByTestId('not-found').getByRole('link').click();
    await expect(page).toHaveURL('/');
    await expect(page.locator('.math-problem-container')).toContainText('÷');
  });

  test('preset chips fit a small phone', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/settings');

    const chips = page.locator('[data-preset]');
    await expect(chips).toHaveCount(10);
    const overflowing = await chips.evaluateAll((buttons) =>
      buttons.filter((button) => button.scrollWidth > button.clientWidth).map((button) => button.getAttribute('data-preset'))
    );
    expect(overflowing).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
});
