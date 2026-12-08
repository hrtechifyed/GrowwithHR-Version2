import { expect, test } from "@playwright/test";
import { blockThirdPartyAssets } from "./first-party-only";

test.beforeEach(async ({ page, baseURL }) => blockThirdPartyAssets(page, baseURL));

for (const width of [390, 1280]) {
  test(`Founder Demo → Home → Sample Reports uses only the intended page at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(() => {
      const recordedHrefs: string[] = [];
      (window as any).__stylesheetChanges = recordedHrefs;
      new MutationObserver(records => {
        for (const record of records) {
          const element = record.target;
          if (element instanceof HTMLLinkElement && element.rel === "stylesheet") {
            recordedHrefs.push(element.getAttribute("href") ?? "");
          }
        }
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ["href"] });
    });
    const docs: string[] = [];
    page.on("request", request => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) docs.push(new URL(request.url()).pathname);
    });
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Primary navigation" });
    const openMobile = async () => {
      if (width < 901) await nav.getByRole("button", { name: "Open navigation" }).click();
    };
    const hero = page.getByRole("tablist", { name: "What would you like to explore?" });
    await openMobile();
    await nav.getByRole("link", { name: "Founder Demo", exact: true }).click();
    await expect(page).toHaveURL(/\/#founder-decision-demo$/);
    await expect(hero.getByRole("tab", { name: "Founder demo" })).toHaveAttribute("aria-selected", "true");
    await page.getByRole("link", { name: "GrowWithHR home" }).click();
    await expect(page).toHaveURL(/\/#home$/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect(hero.getByRole("tab", { name: "Founder demo" })).toHaveAttribute("aria-selected", "true");
    await hero.getByRole("tab", { name: "India compliance" }).click();
    await expect(hero.getByRole("tab", { name: "India compliance" })).toHaveAttribute("aria-selected", "true");
    expect(await page.evaluate(() => (window as any).__stylesheetChanges)).toEqual([]);
    expect(docs).toEqual(["/"]);

    await openMobile();
    await nav.getByRole("link", { name: "Sample Reports", exact: true }).click();
    await expect(page).toHaveURL(/\/sample-reports\.html$/);
    await expect(page.getByRole("heading", { name: /See the full report format/ })).toBeVisible();
    await expect(page.getByText("Flagship", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "View Complete Organization Sample" })).toHaveAttribute("href", "organization-structure-report.html?sample=1");
    await expect(page.getByRole("link", { name: "View Complete Compliance Readiness Sample" })).toHaveAttribute("href", "sample-advisory-report.html");
    await expect(nav.getByRole("link", { name: "Sample Reports", includeHidden: true })).toHaveAttribute("aria-current", "page");
    expect(await page.evaluate(() => (window as any).__stylesheetChanges)).toEqual([]);
    expect(docs).toEqual(["/", "/sample-reports.html"]);
  });
}

test("a slow homepage script never exposes all three layouts before tabs activate", async ({ page }) => {
  let releaseScript!: () => void;
  const held = new Promise<void>(resolve => { releaseScript = resolve; });
  await page.route("**/js/guided-hero.js*", async route => { await held; await route.continue(); });

  try {
    await page.goto("/", { waitUntil: "commit" });
    await expect(page.locator("#guided-founder")).toBeVisible();
    await expect(page.locator("#guided-founder")).toContainText("Delegate approvals first");
    await expect(page.locator(".guided-hero-panel:visible")).toHaveCount(1);
    await expect(page.locator("#guided-india")).toBeHidden();
    await expect(page.locator("#guided-global")).toBeHidden();
  } finally {
    releaseScript();
  }
  await expect(page.getByRole("tablist", { name: "What would you like to explore?" })).toBeVisible();
  await expect(page.locator(".guided-hero-panel:visible")).toHaveCount(1);
});
