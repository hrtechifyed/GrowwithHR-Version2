import { expect, test } from '@playwright/test';

test.describe('legacy advisory entry and first transition', () => {
  test('the legacy invitation routes to the current assessment and advances from the first question', async ({ page }) => {
    await page.goto('/assessment.html?e2e=1');
    await expect(page).toHaveURL(/\/analyze-company\.html\?e2e=1$/);

    await page.locator('#indiaReviewScope').selectOption('india');
    await page.getByRole('button', { name: 'Start compliance review' }).click();
    await expect(page.locator('#companyName')).toBeVisible();
    await page.locator('#companyName').fill('Synthetic Compliance Fixture');
    await page.locator('#industry').fill('People analytics platform');
    await page.locator('#nature').fill('We provide software to growing businesses.');
    await page.locator('#nextButton').click();

    await expect(page.locator('#stepTitle')).toContainText('context around its stage');
    await expect(page.locator('#storyForm')).toHaveCount(1);
  });
});
