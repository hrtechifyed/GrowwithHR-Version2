import { expect, test } from "@playwright/test";
import { blockThirdPartyAssets } from "./first-party-only";

test.beforeEach(async ({ page, baseURL }) => blockThirdPartyAssets(page, baseURL));

test("the help assistant loads once on public pages and does not mount inside private journeys", async ({ page }) => {
    for (const route of ["/", "/founder-toolkit.html", "/more-info.html#about", "/sample-reports.html", "/official-resources.html"]) {
        await page.goto(route);
        await expect(page.locator("script[data-growwithhr-site-help]"), route).toHaveCount(1);
        await expect(page.locator('link[href*="css/site-help.css"]'), route).toHaveCount(1);
        expect(await page.evaluate(() => typeof (window as any).GrowWithHRSiteHelp?.mount), route).toBe("function");
    }

    for (const route of ["/decision-review.html", "/compliance-intelligence.html", "/my-reports.html"]) {
        await page.goto(route);
        await expect(page.locator("[data-site-shell-header]"), route).toHaveCount(1);
        await expect(page.locator("script[data-growwithhr-site-help]"), route).toHaveCount(0);
    }
});

test("a blocked help asset does not disturb the primary founder journey", async ({ page }) => {
    await page.route("**/css/site-help.css*", route => route.abort());
    await page.goto("/");
    await page.getByRole("link", { name: /try the founder demo/i }).first().click();
    await expect(page.locator("#founder-decision-demo")).toBeVisible();
    await expect(page).toHaveURL(/#founder-decision-demo$/);
});


test("the navigation overlay and help control do not compete on a narrow phone", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto("/");
    const help = page.getByRole("button", { name: "Site help" });
    await expect(help).toBeVisible();
    await page.getByRole("button", { name: "Open navigation" }).click();
    await expect(help).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(help).toBeVisible();
});
