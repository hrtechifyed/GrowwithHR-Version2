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
      const mobile = await page.evaluate(() => matchMedia("(max-width: 900px)").matches);
      await expect(surface, route).toHaveCSS("background-color", mobile ? "rgba(0, 0, 0, 0)" : "rgb(33, 24, 18)");
      await expect(page.locator("[data-site-shell-footer]"), route).toHaveCount(1);
    }
  });
}

for (const width of [320, 390, 768, 900, 901, 1024, 1280, 1440]) {
  test(`the branded navigation fits and works at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/index.html");
    const header = page.locator(".site-header-shell");
    const nav = header.getByRole("navigation", { name: "Primary navigation" });
    const menu = nav.locator(".site-nav-toggle");
    const logo = header.getByRole("link", { name: "GrowWithHR home" });
    const brand = nav.getByText("GrowWithHR", { exact: true });
    const demo = nav.getByRole("link", { name: "Founder Demo" });
    await expect(logo).toBeVisible();
    await expect(brand).toBeVisible();
    const logoBox = (await logo.boundingBox())!;
    const brandBox = (await brand.boundingBox())!;
    expect(logoBox.x + logoBox.width).toBeLessThanOrEqual(brandBox.x);
    if (width <= 900) {
      await expect(menu).toHaveText("Menu");
      await expect(menu).toHaveAccessibleName(/Open navigation menu/i);
      await expect(nav).toHaveCSS("border-top-width", "0px");
      await expect(nav).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      const button = (await menu.boundingBox())!;
      expect(button.height).toBeGreaterThanOrEqual(44);
      expect(brandBox.x + brandBox.width).toBeLessThanOrEqual(button.x);
      expect((await header.boundingBox())!.height).toBeLessThanOrEqual(60);
      await expect(demo).toBeHidden();
      await menu.click();
      await expect(menu).toHaveAttribute("aria-expanded", "true");
      await expect(demo).toBeFocused();
      const panel = nav.locator("#siteNavLinks");
      await expect(panel).toHaveCSS("background-color", "rgb(33, 24, 18)");
      const box = (await panel.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
      await page.keyboard.press("Escape");
      await expect(menu).toBeFocused();
      await expect(demo).toBeHidden();
    } else {
      await expect(menu).toBeHidden();
      await expect(nav).toHaveCSS("background-color", "rgb(33, 24, 18)");
      const sample = nav.getByRole("link", { name: "Sample Reports" });
      const more = nav.getByRole("button", { name: "More" });
      await expect(demo).toBeVisible();
      await expect(sample).toBeVisible();
      await expect(more).toBeVisible();
      const moreBox = (await more.boundingBox())!;
      expect(moreBox.x + moreBox.width).toBeLessThanOrEqual(width);
    }
    const analyze = nav.getByRole("button", { name: "Analyze" });
    if (width <= 900) await menu.click();
    await analyze.click();
    await expect(nav.getByRole("link", { name: "HR Compliance Readiness" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Sample Reports" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  });
}

test("switching from the open phone menu to desktop releases page scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await page.goto("/index.html");
  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  const menu = nav.locator(".site-nav-toggle");
  await menu.click();
  await expect(page.locator("html")).toHaveClass(/site-nav-open/);
  await page.setViewportSize({ width: 1024, height: 820 });
  await expect(menu).toBeHidden();
  await expect(page.locator("html")).not.toHaveClass(/site-nav-open/);
  await expect(page.locator("main")).not.toHaveAttribute("inert", "");
  await expect(nav.getByRole("link", { name: "Founder Demo" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 820 });
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(nav.getByRole("link", { name: "Founder Demo" })).toBeHidden();
});

test("an open phone submenu does not move the destination before activation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/index.html");
  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  await nav.getByRole("button", { name: "Open navigation menu" }).click();
  const analyze = nav.getByRole("button", { name: "Analyze", exact: true });
  await analyze.click();
  await expect(analyze).toHaveAttribute("aria-expanded", "true");
  const sample = nav.getByRole("link", { name: "Sample Reports", exact: true });
  await sample.focus();
  await expect(analyze).toHaveAttribute("aria-expanded", "true");
  await sample.click();
  await expect(page).toHaveURL(/sample-reports\.html$/);
  await expect(page.getByRole("heading", { name: /See the full report format/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open navigation menu" })).toHaveAttribute("aria-expanded", "false");
});
