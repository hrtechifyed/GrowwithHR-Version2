import { expect, test } from "@playwright/test";
import { blockThirdPartyAssets } from "./first-party-only";

test.beforeEach(async ({ page, baseURL }) => blockThirdPartyAssets(page, baseURL));

const storageKey = "growwithhr.global-strategy.baseline.v1";
const url = "./global-strategy.html";

test("blank and explicit no paths do not invent business observations", async ({ page }) => {
    await page.goto(url);
    await page.getByRole("button", { name: "Find what to review" }).click();
    await expect(page.getByRole("heading", { name: "2. Choose what to review" })).toBeFocused();
    await expect(page.getByText("Your answers don’t establish a specific change", { exact: false })).toBeVisible();
    await expect(page.getByText("Previous headcount", { exact: true }).last()).toBeVisible();
    await expect(page.locator(".strategy-rec")).toHaveCount(0);
    for (const [field, val] of [
        ["previousHeadcount", "0"], ["currentHeadcount", "0"],
        ["previousLayers", "0"], ["currentLayers", "0"]
    ]) await page.locator(`[name="${field}"]`).fill(val);
    for (const field of ["costs", "bottleneck", "funding", "rollout"]) {
        await page.locator(`[name="${field}"]`).selectOption("no");
    }
    await page.getByRole("button", { name: "Find what to review" }).click();
    await expect(page.getByText("None of the business changes covered", { exact: false })).toBeVisible();
    await expect(page.locator("#strategyMissing")).toBeHidden();
    await expect(page.locator(".strategy-rec")).toHaveCount(0);
});

test("fictional example is marked and cannot be persisted accidentally", async ({ page }) => {
    await page.goto(url);
    await page.getByRole("button", { name: "Try fictional example" }).click();
    await page.getByRole("button", { name: "Find what to review" }).click();
    await expect(page.getByText("Fictional example.", { exact: false })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Unblock routine decisions" })).toBeVisible();
    await expect(page.getByText("Approval turnaround and unresolved escalations.", { exact: false })).toBeVisible();
    await expect(page.locator(".strategy-rec")).toHaveCount(3);
    await page.getByLabel("Current headcount").fill("46");
    await expect(page.locator("#strategyResults")).toBeHidden();
    await page.getByText("Use a saved baseline").click();
    await page.getByRole("button", { name: "Save current as baseline" }).click();
    await expect(page.getByRole("status")).toHaveText(/weren’t saved/);
    expect(await page.evaluate((key) => localStorage.getItem(key), storageKey)).toBeNull();
    await page.getByRole("button", { name: "Clear inputs" }).click();
    await expect(page.getByLabel("Current headcount")).toHaveValue("");
});

test("save, reload, compare and delete baseline without persisting business signals", async ({ page }) => {
    const posted: string[] = [];
    page.on("request", (request) => { if (request.method() !== "GET" || ["xhr", "fetch"].includes(request.resourceType())) posted.push(request.url()); });
    await page.goto(url);
    await page.getByLabel("Current headcount").fill("0");
    await page.getByLabel("Current reporting layers").fill("2");
    await page.locator("[name=bottleneck]").selectOption("yes");
    await page.getByText("Use a saved baseline").click();
    await page.getByRole("button", { name: "Save current as baseline" }).click();
    await expect(page.getByRole("status")).toHaveText("Current counts saved in this browser.");
    expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || "{}"), storageKey)).toEqual({ headcount: 0, layers: 2 });
    await page.reload();
    await expect(page.locator("[name=bottleneck]")).toHaveValue("");
    await page.getByLabel("Current headcount").fill("8");
    await page.getByText("Use a saved baseline").click();
    await page.getByRole("button", { name: "Load saved baseline" }).click();
    await expect(page.getByLabel("Previous headcount")).toHaveValue("0");
    await expect(page.getByLabel("Current headcount")).toHaveValue("8");
    await page.getByRole("button", { name: "Find what to review" }).click();
    await expect(page.getByText("Reported headcount changed from 0 to 8.", { exact: false })).toBeVisible();
    await expect(page.locator(".strategy-rec")).toHaveCount(1);
    await page.getByRole("button", { name: "Delete saved baseline" }).click();
    expect(await page.evaluate((key) => localStorage.getItem(key), storageKey)).toBeNull();
    expect(posted).toEqual([]);
});

test("corrupt and unavailable storage fail without preventing advice", async ({ page }) => {
    await page.addInitScript((key) => localStorage.setItem(key, "invalid JSON"), storageKey);
    await page.goto(url);
    await page.getByText("Use a saved baseline").click();
    await page.getByRole("button", { name: "Load saved baseline" }).click();
    await expect(page.getByRole("status")).toHaveText(/could not be read/);
    await page.evaluate(() => { Storage.prototype.setItem = () => { throw Error("blocked"); }; });
    await page.getByLabel("Current headcount").fill("22");
    await page.getByRole("button", { name: "Save current as baseline" }).click();
    await expect(page.getByRole("status")).toHaveText(/did not let/);
    await page.locator("[name=rollout]").selectOption("yes");
    await page.getByRole("button", { name: "Find what to review" }).click();
    await expect(page.getByRole("heading", { name: "Assign launch ownership before expanding" })).toBeVisible();
});

test("on a narrow viewport, invalid fields do not generate reviews and fixes recover", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(url);
    await page.getByLabel("Current headcount").fill("1000001");
    await page.getByRole("button", { name: "Find what to review" }).click();
    await expect(page.locator("#strategyResults")).toBeHidden();
    await page.getByLabel("Current headcount").fill("1");
    await page.getByLabel("Previous headcount").fill("2");
    await page.getByRole("button", { name: "Find what to review" }).click();
    await expect(page.getByRole("heading", { name: "Check ownership after a smaller team" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await expect(page.getByRole("link", { name: /Decision Scenario Studio/ })).toHaveAttribute("href", "decision-scenario-studio.html");
});
