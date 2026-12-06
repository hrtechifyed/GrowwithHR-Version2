import { expect, test } from "@playwright/test";

test("company analysis surfaces choices before workspace help", async ({ page }) => {
  await page.goto("/intelligence-hub.html", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Choose what you need to decide next." })).toBeVisible();
  const assessments = page.getByRole("heading", { name: "Find the right assessment." });
  const workspace = page.getByRole("heading", { name: "Pick up from your last assessment." });
  await expect(assessments).toBeVisible();
  await expect(workspace).toBeVisible();
  expect((await assessments.boundingBox())!.y).toBeLessThan((await workspace.boundingBox())!.y);

  await page.locator("#organizationAnalysisLink").click();
  await expect(page).toHaveURL(/organization-intelligence\.html$/);
  await expect(page.getByRole("link", { name: "Start analysis", exact: true })).toBeVisible();
});

test("narrow sample report displays all section links without clipping", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/sample-advisory-report.html", { waitUntil: "domcontentloaded" });
  const contents = page.getByRole("navigation", { name: "Sample report sections" });
  await expect(contents.getByRole("link")).toHaveCount(5);
  const links = await contents.getByRole("link").all();
  expect(links).toHaveLength(5);
  const bounds = (await contents.boundingBox())!;
  for (const link of links) {
    const rect = (await link.boundingBox())!;
    expect(rect.x).toBeGreaterThanOrEqual(bounds.x);
    expect(rect.x + rect.width).toBeLessThanOrEqual(bounds.x + bounds.width + 1);
    expect(rect.height).toBeGreaterThanOrEqual(44);
  }

  await links[2].click();
  await expect(page).toHaveURL(/#sample-section-3$/);
  await expect(page.getByRole("heading", { name: /Recommended HR Practices/i })).toBeVisible();
});
