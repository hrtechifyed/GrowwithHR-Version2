import { expect, test } from '@playwright/test';

test.describe('advisory assessment shared stage', () => {
  test('starts one assessment question after confirming the India scope', async ({ page }) => {
    await page.goto('/analyze-company.html?e2e=1');

    const start = page.getByTestId('begin-executive-assessment');
    await expect(start).toBeDisabled();
    await page.locator('#indiaReviewScope').selectOption('india');
    await expect(start).toBeEnabled();
    await start.click();

    await expect(page.locator('#landingScreen')).toBeHidden();
    await expect(page.locator('#conversationWorkspace')).toBeVisible();
    const question = page.locator('#storyForm');
    await expect(question).toHaveCount(1);
    await expect(question).toBeVisible();
    await expect(page.locator('#companyName')).toBeVisible();
    await expect(page.locator('#nextButton')).toBeVisible();
  });
});
