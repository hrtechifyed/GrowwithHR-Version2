import { expect, test } from "@playwright/test";

test("desktop founder navigation keeps one brand link and keyboard-operable disclosures", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/sample-reports.html");

  const header = page.locator("[data-site-shell-header]");
  const nav = header.getByRole("navigation", { name: "Primary navigation" });
  const analyze = nav.getByRole("button", { name: "Analyze", exact: true });
  const assessments = nav.locator("#siteAnalyzeMenu");
  const org = assessments.getByRole("link", { name: "Organization & Growth", exact: true });
  const demo = nav.getByRole("link", { name: "Founder Demo", exact: true });

  await expect(header.getByRole("link", { name: "GrowWithHR home" })).toHaveAttribute("href", "index.html#home");
  await expect(nav.locator("#siteNavLinks > *")).toHaveCount(4);
  await expect(demo).toHaveAttribute("href", "index.html#founder-decision-demo");
  await analyze.focus();
  await expect(assessments).toBeHidden();
  await analyze.press("Enter");
  await expect(analyze).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await expect(org).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(analyze).toBeFocused();
  await expect(analyze).toHaveAttribute("aria-expanded", "false");
  await expect(assessments).toBeHidden();

  await demo.click();
  await expect(page).toHaveURL(/index\.html#founder-decision-demo$/);
  await expect(page.locator("#founder-decision-demo")).toBeVisible();
});

test("narrow mobile menu opens, fits the viewport, and returns focus in two Escape steps", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/compliance-intelligence.html");

  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  const toggle = nav.getByRole("button", { name: "Open navigation" });
  const demo = nav.getByRole("link", { name: "Founder Demo", exact: true });
  await expect(demo).toBeHidden();
  await toggle.click();
  await expect(demo).toBeFocused();
  const panel = nav.locator("#siteNavLinks");
  expect(await panel.evaluate(el => {
    const bounds = el.getBoundingClientRect();
    return bounds.left >= 0 && bounds.right <= window.innerWidth;
  })).toBe(true);

  const more = nav.getByRole("button", { name: "More", exact: true });
  await more.click();
  await expect(nav.getByRole("link", { name: "Sources & Methodology" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(more).toBeFocused();
  await expect(panel).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await expect(panel).toBeHidden();
  await expect(page.locator("main")).not.toHaveAttribute("inert", "");
});
