import { expect, test } from "@playwright/test";
import { blockThirdPartyAssets } from "./first-party-only";

test.beforeEach(async ({ page, baseURL }) => blockThirdPartyAssets(page, baseURL));

for (const width of [320, 390, 1280]) {
  test(`guided homepage exposes three working paths at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/index.html");

    const tabs = page.getByRole("tablist", { name: "What would you like to explore?" });
    const globalTab = tabs.getByRole("tab", { name: "Global tools" });
    const indiaTab = tabs.getByRole("tab", { name: "India compliance" });
    const founderTab = tabs.getByRole("tab", { name: "Founder demo" });
    await expect(globalTab).toHaveAttribute("aria-selected", "true");
    await expect(indiaTab).toHaveAttribute("tabindex", "-1");
    await expect(page.getByRole("link", { name: "Start Organization & Growth" })).toHaveAttribute("href", "organization-intelligence.html");
    await expect(page.getByRole("tabpanel", { name: "Global tools" }).getByRole("link", { name: "Explore the global toolkit" })).toHaveAttribute("href", "founder-toolkit.html");

    await globalTab.focus();
    await globalTab.press("ArrowRight");
    await expect(indiaTab).toBeFocused();
    await expect(indiaTab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tabpanel", { name: "India compliance" }).getByRole("link", { name: "Start India compliance review" })).toHaveAttribute("href", "compliance-intelligence.html");
    await expect(page.locator("#guided-global")).toBeHidden();

    await indiaTab.press("End");
    await expect(founderTab).toBeFocused();
    await founderTab.press("Home");
    await expect(globalTab).toBeFocused();
    await founderTab.click();
    const panel = page.getByRole("tabpanel", { name: "Founder demo" });
    await expect(panel).toBeVisible();
    await panel.getByRole("link", { name: "Compare hiring options" }).click();
    await expect(page).toHaveURL(/#founder-decision-demo$/);
    const demo = page.locator("#founder-decision-demo");
    await expect(demo.getByRole("heading", { name: "Delegate approvals first" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  });
}

test.describe("guided homepage without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("keeps all starting links visible with no inactive controls", async ({ page }) => {
    await page.goto("/index.html");
    await expect(page.getByRole("tablist")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Open Organization & Growth" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Start India compliance review" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Compare hiring options" })).toBeVisible();
  });
});
