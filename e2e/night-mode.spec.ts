import { test, expect } from '@playwright/test';

test.describe('Browser night modes', () => {
  test.use({ colorScheme: 'dark' });

  test('asks Dark Reader to leave the page alone', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('meta[name="darkreader-lock"]')).toHaveCount(1);
  });

  test('shows the white-outlined mascot image in the dark theme', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    const mascot = page.locator('.math-problem-container [data-mood] img');
    await expect(mascot).toHaveCount(2);
    await expect(mascot.first()).toBeHidden();
    await expect(mascot.last()).toBeVisible();
    await expect(mascot.last()).toHaveAttribute('src', /stroke%3D%22%23FFFFFF%22/);

    const loaded = await mascot.last().evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
    expect(loaded).toBe(true);
  });
});
