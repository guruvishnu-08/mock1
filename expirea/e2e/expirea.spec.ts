import { expect, test } from '@playwright/test';

test.describe('Expirea E2E flows', () => {
  test('styleguide fits cleanly at 360px mobile width without horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/styleguide');
    await expect(page.getByRole('heading', { name: 'Design System & Styleguide' })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('register, search, compare, track a document, and save a record', async ({ page }) => {
    const uniqueEmail = `e2e-${Date.now()}@expirea.local`;

    // Register
    await page.goto('/login');
    await page.getByRole('tab', { name: 'Register' }).click();
    await page.getByLabel('Full name').fill('E2E User');
    await page.getByLabel('Email address').fill(uniqueEmail);
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByRole('heading', { name: 'Your expiry dashboard' })).toBeVisible();

    // Search & URL state restore
    await page.goto('/documents');
    await page.getByLabel('Search').fill('passport');
    await expect(page).toHaveURL(/search=passport/);
    await expect(page.getByRole('link', { name: 'Passport' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('link', { name: 'Passport' })).toBeVisible();

    // Add to compare & compare 2 items
    await page.getByRole('button', { name: 'Clear all' }).click();
    const addButtons = page.getByRole('button', { name: 'Add to compare' });
    await addButtons.nth(0).click();
    await addButtons.nth(1).click();
    await page.goto('/compare');
    await expect(page.getByRole('heading', { name: 'Compare documents' })).toBeVisible();
    await page.getByRole('button', { name: 'Save snapshot to Records' }).click();
    await expect(page.getByRole('heading', { name: 'Records' })).toBeVisible();
    await expect(page.getByText(/Immutable comparison snapshot/i)).toBeVisible();

    // Track a document
    await page.goto('/my-documents');
    await page.getByRole('button', { name: 'Add document' }).click();
    await page.getByLabel('Nickname').fill('E2E Tracked Doc');
    await page.getByLabel('Issue date (YYYY-MM-DD)').fill('2025-01-01');
    await page.getByLabel('Expiry date (YYYY-MM-DD)').fill('2028-01-01');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('E2E Tracked Doc')).toBeVisible();
  });

  test('admin can verify a document type with sourceUrl and lastVerified', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email address').fill('admin@expirea.local');
    await page.getByLabel('Password').fill('AdminPassword123!');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('heading', { name: 'Your expiry dashboard' })).toBeVisible();

    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Admin Console' })).toBeVisible();
    await page.getByRole('button', { name: 'Edit' }).first().click();
    await page.getByLabel('Official source name').fill('Official Verification Source');
    await page.getByLabel('Official source URL').fill('https://example.gov/official');
    await page.getByLabel('Last verified (YYYY-MM-DD)').fill('2026-12-30');
    await page.getByLabel('Status').selectOption('verified');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Verified').first()).toBeVisible();
  });
});
