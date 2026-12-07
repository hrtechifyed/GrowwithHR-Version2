import { expect, test } from "@playwright/test";
import { blockThirdPartyAssets } from "./first-party-only";

test.beforeEach(async ({ page, baseURL }) => blockThirdPartyAssets(page, baseURL));

for (const routes of [
  ["index.html", "founder-toolkit.html", "organization-intelligence.html", "compliance-intelligence.html", "sample-reports.html"],
  ["sample-advisory-report.html", "my-reports.html", "official-resources.html", "more-info.html", "security.html", "terms.html"],
  ["growth-roadmap.html", "compliance-roadmap.html", "people-roadmap.html", "advisory-dashboard.html", "m4-explainable-intelligence.html", "m5-compliance-workspace.html"],
  ["analyze-company.html", "analyze-company-v3.html", "decision-review.html", "decision-scenario-studio.html", "global-board-readiness.html", "global-work-design.html"],
  ["global-strategy.html", "executive-advisory-report.html", "founding-beta.html", "intelligence-hub.html", "organization-structure-methodology.html", "organization-structure-report.html"],
  ["policy-review.html", "reminder-preferences.html", "workforce-capability-methodology.html", "workforce-capability-planning.html", "workforce-capability-report.html"],
]) {
  test(`shared product colour and unchanged logo from ${routes[0]}`, async ({ page }) => {
    for (const route of routes) {
      await page.goto(`/${route}`, { waitUntil: "domcontentloaded" });
      const brand = page.locator(".site-brand-logo img");
      await expect(brand, route).toHaveCount(1);
      await expect(brand, route).toHaveAttribute("src", "assets/hrtechify-logo.png");
      await expect.poll(() => brand.evaluate(img => (img as HTMLImageElement).naturalWidth), { message: route }).toBeGreaterThan(0);
      await expect(page.locator("body"), route).toHaveCSS("background-color", "rgb(23, 18, 15)");
      const surface = page.locator(".site-nav-glass");
      await expect(surface, route).toHaveCSS("background-color", "rgb(33, 24, 18)");
      await expect(page.locator("[data-site-shell-footer]"), route).toHaveCount(1);
    }
  });
}
