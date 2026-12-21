import { expect, test } from "@playwright/test";

test("Organization rejects a .con domain before making a report request", async ({ page }) => {
  const allocations: string[] = [];
  await page.route("**/api/report-id", async (route) => {
    allocations.push(route.request().postDataJSON().email);
    // Use the ordinary local preview fallback without creating a real workspace.
    await route.fulfill({ status: 503, json: { error: "Test allocator unavailable" } });
  });
  await page.goto("/organization-intelligence.html");
  await expect(page.locator("#organizationAutosaveStatus")).toBeVisible();
  await page.locator("#companyName").fill("Juniper QA");
  await page.locator("#industry").fill("Software");
  await page.locator("#employees").fill("38");
  const input = page.locator("#email");
  await input.fill("founder@example.CON");
  await page.getByRole("button", { name: /Organization structure/i }).click();
  await page.locator("#locations").fill("2");
  await page.getByRole("button", { name: /Ownership & operating model/i }).click();
  const submit = page.getByRole("button", { name: /Generate Organization Structure Report/ });
  await submit.click();
  await expect.poll(() => input.evaluate((field: HTMLInputElement) => field.validationMessage)).toContain(".con");
  expect(allocations).toEqual([]);
  await expect(page).toHaveURL(/organization-intelligence\.html/);

  await page.getByRole("button", { name: /Company context/i }).click();
  await input.fill("founder+qa@example.co.in");
  await expect.poll(() => input.evaluate((field: HTMLInputElement) => field.validationMessage)).toBe("");
  await page.getByRole("button", { name: /Ownership & operating model/i }).click();
  await submit.click();
  await expect(page).toHaveURL(/organization-structure-report\.html/);
  expect(allocations).toEqual(["founder+qa@example.co.in"]);
});
