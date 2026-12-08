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
    await expect(tabs.getByRole("tab").first()).toHaveText("Founder demo");
    await expect(founderTab).toHaveAttribute("aria-selected", "true");
    await expect(founderTab).toHaveCSS("background-color", "rgb(255, 216, 77)");
    const preview = page.getByRole("tabpanel", { name: "Founder demo" });
    const demo = page.locator("#founder-decision-demo");
    const options = preview.getByRole("list", { name: "Illustrative monthly costs" }).getByRole("listitem");
    await expect(options).toHaveCount(3);
    const sampleCosts = [
      ["Hire a manager", "₹1,25,000", "hire"],
      ["Promote a lead", "₹25,000", "promote"],
      ["Delegate approvals", "₹0", "delegate"]
    ];
    for (const [i, [label, cost, key]] of sampleCosts.entries()) {
      await expect(options.nth(i)).toContainText(label);
      await expect(options.nth(i).locator("strong")).toHaveText(cost);
      await expect(demo.locator(`[data-option="${key}"] [data-cost]`)).toHaveText(`${cost}/mo`);
    }
    await expect(preview.locator(".guided-preview-pick")).toContainText("Delegate approvals");
    await expect(preview.locator(".guided-preview-recommendation")).toContainText(await demo.locator("[data-recommendation]").innerText());
    if (width < 768) {
      const primary = page.getByRole("link", { name: "Try the founder demo" });
      const primaryBox = (await primary.boundingBox())!;
      expect((await preview.boundingBox())!.y).toBeGreaterThanOrEqual(primaryBox.y + primaryBox.height);
    }
    await founderTab.focus();
    await founderTab.press("ArrowRight");
    await expect(globalTab).toBeFocused();
    await expect(globalTab).toHaveAttribute("aria-selected", "true");
    await expect(indiaTab).toHaveAttribute("tabindex", "-1");
    const art = page.locator(".guided-hero-panel:visible .guided-hero-art");
    await expect(art).toHaveCount(1);
    await expect(art).toBeVisible();
    await expect(art).toHaveAttribute("aria-hidden", "true");
    const globalDrawing = await art.innerHTML();

    await expect(page.getByRole("link", { name: "Try the founder demo" })).toHaveAttribute("href", "#founder-decision-demo");
    await expect(page.getByRole("tabpanel", { name: "Global tools" }).getByRole("link", { name: "Open Organization & Growth" })).toHaveAttribute("href", "organization-intelligence.html");
    await expect(page.getByRole("tabpanel", { name: "Global tools" }).getByRole("link", { name: "Explore the global toolkit" })).toHaveAttribute("href", "founder-toolkit.html");

    await globalTab.focus();
    await globalTab.press("ArrowRight");
    await expect(indiaTab).toBeFocused();
    await expect(indiaTab).toHaveAttribute("aria-selected", "true");
    await expect(indiaTab).toHaveCSS("background-color", "rgb(255, 216, 77)");
    await expect(globalTab).not.toHaveCSS("background-color", "rgb(255, 216, 77)");
    await expect(page.getByRole("tabpanel", { name: "India compliance" }).getByRole("link", { name: "Start India compliance review" })).toHaveAttribute("href", "compliance-intelligence.html");
    await expect(page.locator("#guided-global")).toBeHidden();
    await expect(art).toBeVisible();
    const indiaDrawing = await art.innerHTML();
    expect(indiaDrawing).not.toBe(globalDrawing);

    await indiaTab.press("End");
    await expect(indiaTab).toBeFocused();
    await indiaTab.press("Home");
    await expect(founderTab).toBeFocused();
    await founderTab.click();
    await expect(founderTab).toHaveCSS("background-color", "rgb(255, 216, 77)");
    await expect(tabs.locator('[aria-selected="true"]')).toHaveCount(1);
    await indiaTab.click();
    await expect(indiaTab).toHaveCSS("background-color", "rgb(255, 216, 77)");
    await expect(founderTab).not.toHaveCSS("background-color", "rgb(255, 216, 77)");
    await founderTab.click();
    const panel = page.getByRole("tabpanel", { name: "Founder demo" });
    await expect(panel).toBeVisible();
    await expect(art).toHaveCount(0);
    await expect(preview.locator(".guided-preview-recommendation")).toBeVisible();
    await panel.getByRole("link", { name: "Compare hiring options" }).click();
    await expect(page).toHaveURL(/#founder-decision-demo$/);
    await expect(page.locator('[data-nav-key="demo"]')).toHaveAttribute("aria-current", "location");
    await expect(demo.getByRole("heading", { name: "Delegate approvals first" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  });
}

test.describe("guided homepage without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("keeps all starting links visible with no inactive controls", async ({ page }) => {
    await page.goto("/index.html");
    await expect(page.getByRole("tablist")).toHaveCount(0);
    await expect(page.locator("#guided-founder .guided-preview-recommendation")).toBeVisible();
    await expect(page.getByRole("link", { name: "Explore the global toolkit", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Open Organization & Growth" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Start India compliance review" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Compare hiring options" })).toBeVisible();
  });
});


test("a direct demo link uses the shared product palette and highlights Founder demo", async ({ page }) => {
  await page.goto("/index.html#founder-decision-demo");
  const tab = page.getByRole("tab", { name: "Founder demo" });
  await expect(tab).toHaveAttribute("aria-selected", "true");
  await expect(tab).toHaveCSS("background-color", "rgb(255, 216, 77)");
  const navDemo = page.locator('[data-nav-key="demo"]');
  await expect(navDemo).toHaveAttribute("aria-current", "location");
  await expect(navDemo).toHaveClass(/is-active/);
  const demo = page.locator("#founder-decision-demo");
  await expect(demo).toHaveCSS("color-scheme", "dark");
  await expect(demo.getByLabel("Main bottleneck")).toHaveCSS("color-scheme", "dark");
  const colors = await page.evaluate(() => {
    const bg = (e: Element) => getComputedStyle(e).backgroundColor;
    const sample = document.createElement("span");
    sample.style.backgroundColor = "var(--bg-primary)";
    document.body.append(sample);
    const expected = bg(sample);
    sample.remove();
    const area = document.querySelector("#founder-decision-demo")!;
    const demoBg = bg(area);
    const homeBg = bg(document.querySelector(".founder-home")!);
    const input = area.querySelector("select")!;
    const fg = getComputedStyle(input).color;
    const lum = (color: string) => {
      const v = color.match(/\d+/g)!.slice(0, 3).map(Number).map(x => x / 255)
        .map(x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
      return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
    };
    const l1 = lum(fg), l2 = lum(bg(input));
    return { expected, demoBg, homeBg, contrast: (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05) };
  });
  expect(colors.demoBg).toBe(colors.expected);
  expect(colors.homeBg).toBe(colors.demoBg);
  expect(colors.contrast).toBeGreaterThanOrEqual(4.5);
});


test("a static visit can compare options with the backend and APIs blocked", async ({ page }) => {
  const apiCalls: string[] = [];
  await page.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.hostname === "growwithhr.onrender.com" || ["fetch", "xhr", "eventsource"].includes(request.resourceType()) || request.method() !== "GET") {
      apiCalls.push(request.url());
      return route.abort("blockedbyclient");
    }
    return route.fallback();
  });
  await page.goto("/index.html");
  const hero = page.getByRole("region", { name: "Hire a manager, promote a lead, or delegate?" });
  await expect(hero.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(hero.getByText("Compare all three before adding headcount.")).toBeVisible();
  await expect(hero.locator(".fd-button:visible")).toHaveCount(1);
  await hero.getByRole("link", { name: "Try the founder demo", exact: true }).click();
  await expect(page).toHaveURL(/#founder-decision-demo$/);
  const demo = page.locator("#founder-decision-demo");
  await expect(demo.getByRole("heading", { name: "Delegate approvals first" })).toBeVisible();
  await demo.getByLabel("Main bottleneck").selectOption({ label: "The team lacks coaching and manager capacity" });
  await demo.getByRole("button", { name: "Compare options" }).click();
  await expect(demo.getByRole("status")).toContainText("Pilot a broader remit for the lead");
  expect(apiCalls).toEqual([]);
});

for (const mode of ["no-preference", "reduce"] as const) {
    test(`decision motion respects ${mode} and keeps selection manual`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 540 });
        await page.emulateMedia({ reducedMotion: mode });
        await page.goto("/index.html");
        const tabs = page.getByRole("tablist", { name: "What would you like to explore?" });
        const founder = tabs.getByRole("tab", { name: "Founder demo" });
        const comparison = page.getByRole("tabpanel", { name: "Founder demo" });
        const sample = comparison.getByRole("list", { name: "Illustrative monthly costs" });
        await expect(founder).toHaveAttribute("aria-selected", "true");
        await expect(comparison).not.toHaveAttribute("data-preview-revealed", "true");
        await sample.scrollIntoViewIfNeeded();
        await expect(comparison).toHaveAttribute("data-preview-revealed", "true");
        const card = sample.getByRole("listitem").last();
        const result = comparison.locator(".guided-preview-recommendation");
        await expect(card).toHaveCSS("animation-name", mode === "reduce" ? "none" : "gw-option-in");
        await expect(result).toHaveCSS("animation-name", mode === "reduce" ? "none" : "gw-result-highlight");
        await expect(result).toContainText("Delegate approvals first");
        if (mode === "no-preference") {
            const motion = await result.evaluate(element => element.getAnimations().map(a => a.effect?.getComputedTiming().endTime));
            expect(motion).toHaveLength(1);
            expect(motion[0]).toBeCloseTo(950, 1);
        }
        await expect(founder).toHaveAttribute("aria-selected", "true");
        await tabs.getByRole("tab", { name: "Global tools" }).click();
        const lines = page.getByRole("tabpanel", { name: "Global tools" }).locator("svg > *");
        await expect(lines.first()).toHaveCSS("animation-name", mode === "reduce" ? "none" : "gw-diagram-in");
        await expect(tabs.locator('[aria-selected="true"]')).toHaveCount(1);
    });
}
