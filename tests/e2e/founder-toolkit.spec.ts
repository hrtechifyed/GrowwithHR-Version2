import { expect, test } from "@playwright/test";
import { blockThirdPartyAssets } from "./first-party-only";

test.beforeEach(async ({ page, baseURL }) => blockThirdPartyAssets(page, baseURL));

test("desktop navigation identifies India-specific compliance without crowding the top level", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/index.html");
    const nav = page.getByRole("navigation", { name: "Primary navigation" });
    await expect(nav.locator("#siteNavLinks > *")).toHaveCount(4);
    await nav.getByRole("button", { name: "Analyze", exact: true }).click();
    const legal = nav.getByRole("link", { name: "HR Compliance Readiness", exact: true });
    await expect(legal).toHaveAccessibleDescription("India only");
    await expect(legal.locator(".site-nav-scope")).toBeVisible();
    await nav.getByRole("link", { name: "Founder & Leader Toolkit" }).click();
    await expect(page).toHaveURL(/founder-toolkit\.html$/);
    await expect(page.getByRole("heading", { name: "Make the next people decision." })).toBeVisible();
});

test("global and India sections remain distinct and every internal destination exists", async ({ page, request }) => {
    await page.goto("/founder-toolkit.html");
    const global = page.getByRole("region", { name: "For founders and leaders everywhere" });
    const india = page.getByRole("region", { name: "For India operations only" });
    await expect(global.getByRole("link")).toHaveCount(7);
    await expect(india.getByRole("link")).toHaveCount(3);
    await expect(global.getByRole("link", { name: /compliance/i })).toHaveCount(0);
    await expect(india.getByRole("link", { name: "India HR Compliance Readiness" })).toBeVisible();
    const routes = await page.locator("#toolkit .toolkit-grid a").evaluateAll(links => links.map(link => (link as HTMLAnchorElement).href));
    for (const url of new Set(routes)) expect((await request.get(url)).status(), url).toBe(200);
});

test("the toolkit is usable on a narrow phone with no horizontal scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto("/founder-toolkit.html");
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: "Save Decision & Review" })).toBeVisible();
    await expect(main.getByRole("link", { name: "India Policy Review" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});


test("private planning journeys opt out of shared measurement", async ({ page }) => {
    for (const route of ["global-strategy.html", "decision-review.html", "global-work-design.html", "global-board-readiness.html", "policy-review.html", "decision-scenario-studio.html"]) {
        await page.goto("/" + route);
        await expect(page.locator("[data-site-shell-header]"), route).toBeVisible();
        await expect(page.locator("body"), route).toHaveAttribute("data-private-planning", /.*/);
        await expect(page.locator("script[data-growwithhr-product-analytics]"), route).toHaveCount(0);
    }
});


test("the fictional founder demo hands off to an empty private decision, without transferring inputs", async ({ page }) => {
    await page.goto("/index.html#founder-decision-demo");
    await page.getByRole("link", { name: "Use this process on your own decision" }).click();
    await expect(page).toHaveURL(/decision-review\.html$/);
    const main = page.getByRole("main");
    await expect(main).toBeVisible();
    const entered = await main.locator("input[type=text], textarea").evaluateAll(items =>
        items.map(item => (item as HTMLInputElement | HTMLTextAreaElement).value));
    expect(entered.every(value => value === "")).toBe(true);
});
