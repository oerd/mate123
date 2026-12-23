import { test, expect, Page } from '@playwright/test';

const operandFields = 'input[type="number"][max]';
const storageKey = 'math-practice:testParameters';

const viewports = [
  { name: 'desktop', size: { width: 1280, height: 720 } },
  { name: 'phone', size: { width: 390, height: 844 } },
];

const saved = (page: Page, key: string) =>
  page.evaluate(([storage, field]) => JSON.parse(localStorage.getItem(storage) ?? '{}')[field], [storageKey, key]);

const shown = (page: Page) =>
  page.locator(operandFields).evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value));

const clear = async (page: Page) => {
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Backspace');
};

for (const viewport of viewports) {
  test.describe(`Operand fields on a ${viewport.name}`, () => {
    test.use({ viewport: viewport.size });

    test('can be emptied and retyped without a zero appearing', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto('/s/add-sub-1-50');
      await expect(page).toHaveURL('/');
      await page.goto('/settings');

      const fields = page.locator(operandFields);
      const shareLink = page.getByTestId('share-link');
      await expect(fields).toHaveCount(4);
      await expect.poll(() => shown(page)).toEqual(['1', '50', '1', '50']);

      const steps = [
        { index: 1, key: 'firstOperandMax', before: 50, digits: ['2', '5'] },
        { index: 0, key: 'firstOperandMin', before: 1, digits: ['1', '2'] },
        { index: 3, key: 'secondOperandMax', before: 50, digits: ['3', '0'] },
        { index: 2, key: 'secondOperandMin', before: 1, digits: ['1', '5'] },
      ];

      for (const step of steps) {
        const field = fields.nth(step.index);
        const linkBefore = await shareLink.textContent();
        await field.focus();
        await clear(page);

        await expect(field).toHaveValue('');
        await expect(shareLink).toHaveText(linkBefore ?? '');
        expect(await saved(page, step.key)).toBe(step.before);

        let typed = '';
        for (const digit of step.digits) {
          await page.keyboard.type(digit);
          typed += digit;
          await expect(field).toHaveValue(typed);
          await expect.poll(() => saved(page, step.key)).toBe(Number(typed));
        }
      }

      await expect.poll(() => shown(page)).toEqual(['12', '25', '15', '30']);
      await expect(shareLink).toHaveText('localhost:3000/s/add-sub-12-25-15-30');

      await page.reload();
      await expect.poll(() => shown(page)).toEqual(['12', '25', '15', '30']);
      expect(errors).toEqual([]);
    });

    test('accept a zero typed on purpose', async ({ page }) => {
      await page.goto('/settings');
      const field = page.locator(operandFields).first();

      await field.focus();
      await clear(page);
      await page.keyboard.type('0');

      await expect(field).toHaveValue('0');
      await expect.poll(() => saved(page, 'firstOperandMin')).toBe(0);

      await page.keyboard.type('7');
      await expect(field).toHaveValue('7');
      await expect.poll(() => saved(page, 'firstOperandMin')).toBe(7);
    });

    test('show the saved number again when left empty', async ({ page }) => {
      await page.goto('/settings');
      const fields = page.locator(operandFields);
      const field = fields.nth(1);

      await field.focus();
      await clear(page);
      await page.keyboard.type('8');
      await clear(page);
      await expect(field).toHaveValue('');

      await page.keyboard.press('Tab');

      await expect(fields.nth(2)).toBeFocused();
      await expect(field).toHaveValue('8');
      expect(await saved(page, 'firstOperandMax')).toBe(8);
    });
  });
}
