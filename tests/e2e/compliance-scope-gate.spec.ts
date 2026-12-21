import { expect, test } from "@playwright/test";

test("India review scope is mounted after the page is parsed and gates the assessment", async ({ page }) => {
  await page.goto("/compliance-intelligence.html", { waitUntil: "domcontentloaded" });

  const scope = page.locator("#indiaReviewScope");
  const start = page.locator("#startAssessment");
  const status = page.locator("#indiaReviewStatus");

  await expect(scope).toBeVisible();
  await expect(start).toBeDisabled();
  await expect(status).toContainText("Choose an India scope");

  await scope.selectOption("india");
  await expect(start).toBeEnabled();
  await expect(status).toContainText("India operations only");

  await scope.selectOption("outside");
  await expect(start).toBeDisabled();
  await expect(status).toContainText("not available");

  await scope.selectOption("mixed");
  await expect(start).toBeEnabled();
  await expect(status).toContainText("Exclude other countries");

  await scope.selectOption("unknown");
  await expect(start).toBeDisabled();
  await expect(status).toContainText("Confirm whether your scope");
});
