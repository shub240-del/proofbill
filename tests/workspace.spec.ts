import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('walks through cited review, discrepancy, correction and recorded approval', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Verify Stripe invoices against signed contracts' })).toBeVisible();
  await page.getByRole('link', { name: 'Try the invoice review' }).click();
  await expect(page.getByText('+$900.00').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve in ProofBill' })).toBeDisabled();
  await page.getByRole('link', { name: 'New review' }).click();
  await page.getByRole('button', { name: 'Use built-in sample' }).click();
  await expect(page.getByRole('heading', { name: 'Review cited terms' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirm terms' })).toBeDisabled();
  await expect(page.getByRole('link', { name: 'Open PDF' })).toHaveAttribute('href', '/synthetic-order.pdf#page=1');
  await page.getByLabel('Monthly fee interpretation').selectOption('included');
  await page.getByRole('button', { name: 'Confirm terms' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Run verification with the current inputs' })).toBeVisible();
  await page.getByRole('button', { name: 'Run verification' }).click();
  await expect(page.getByText('The draft disagrees with the contract')).toBeVisible();
  await page.locator('summary').filter({ hasText: 'API usage overage' }).click();
  await expect(page.getByRole('link', { name: 'Read § 1.2 on PDF page 1' })).toBeVisible();
  await page.getByLabel('Proposed overage rate').selectOption('2');
  await expect(page.getByRole('button', { name: 'Approve in ProofBill' })).toBeDisabled();
  await page.getByRole('button', { name: 'Run verification' }).click();
  await expect(page.getByText('Ready for approval', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Approve in ProofBill' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Approval recorded', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Approval history' }).click();
  await expect(page.getByRole('heading', { name: 'Approval history' })).toBeVisible();
  await expect(page.getByText('Approved', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Approved', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('shows keyboard focus, unsupported, expired and error states with no axe violations', async ({ page }) => {
  await page.goto('/demo');
  await expect(page.getByRole('main')).toHaveAttribute('aria-busy', 'false');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#workspace-main')).toBeFocused();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations).toEqual([]);
  await page.getByLabel('Proposed overage rate').selectOption('2');
  for (const [scenario, message] of [['expired', 'Snapshot expired'], ['unsupported', 'Unsupported adjustment'], ['error', 'The synthetic draft could not be retrieved. Choose a supported draft and retry.']]) {
    await page.getByLabel('Draft scenario').selectOption(scenario);
    await page.getByRole('button', { name: 'Run verification' }).click();
    await expect(page.getByText(message, { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Approve in ProofBill' })).toBeDisabled();
  }
});

test('loads an identical synthetic PDF and rejects arbitrary documents', async ({ page }) => {
  await page.goto('/demo?view=upload');
  await page.getByLabel('Choose the sample PDF').setInputFiles({ name: 'different.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7') });
  await page.getByRole('button', { name: 'Load selected PDF' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Choose the exact synthetic PDF' })).toBeVisible();
  await page.getByLabel('Choose the sample PDF').setInputFiles('public/synthetic-order.pdf');
  await page.getByRole('button', { name: 'Load selected PDF' }).click();
  await expect(page.getByRole('heading', { name: 'Review cited terms' })).toBeVisible();
});
