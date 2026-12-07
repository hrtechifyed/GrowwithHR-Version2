import { test, expect, type Page } from "@playwright/test";
import { blockThirdPartyAssets } from "./first-party-only";

test.beforeEach(async ({ page, baseURL }) => blockThirdPartyAssets(page, baseURL));
import { readFile } from "node:fs/promises";

const key = "growwithhr.decision-review.v1";
const heading = (page: Page, index: number) => page.getByRole("region", { name: `Action ${index}`, exact: true });
const status = (page: Page) => page.locator("#review-status");
const error = (page: Page) => page.locator("#review-error");

test("records a trial, tracks prerequisite completion and exports a local documented outcome", async ({ page }) => {
    const posted: string[] = [];
    page.on("request", request => { if (request.method() !== "GET" || request.url().includes("private-marker-620")) posted.push(request.url()); });
    await page.goto("/decision-review.html");
    await page.getByRole("button", { name: "Load fictional example" }).click();
    await expect(page.getByLabel("Decision question")).toHaveValue(/Fictional example/);
    await expect(heading(page, 2).getByLabel("Prerequisite action").locator("option:checked")).toHaveText(/Action 1/);
    await heading(page, 2).getByLabel("Action complete").check();
    await page.getByRole("button", { name: "Save decision", exact: true }).click();
    await expect(error(page)).toHaveText(/prerequisites/);
    await expect(heading(page, 2).getByLabel("Action complete")).toBeFocused();
    await heading(page, 1).getByLabel("Action complete").check();
    await expect(page.getByText("2 of 2 actions marked complete.")).toBeVisible();
    await page.getByLabel("Decision owner (role)").fill("Operations lead");
    await page.getByLabel("Review date", { exact: true }).fill("2027-01-20");
    await page.getByLabel("Decision after the trial").selectOption("continue");
    await page.getByRole("button", { name: "Save decision", exact: true }).click();
    await expect(error(page)).toHaveText(/observed result/);
    await page.getByLabel("Observed result").fill("Median turnaround fell to 4 hours. private-marker-620");
    await page.getByRole("button", { name: "Save decision", exact: true }).click();
    await expect(status(page)).toHaveText("Decision saved in this tab only.");
    expect(await page.evaluate(key => localStorage.getItem(key), key)).toBeNull();
    const [download] = await Promise.all([
        page.waitForEvent("download"), page.getByRole("button", { name: "Download text brief" }).click()
    ]);
    expect(download.suggestedFilename()).toBe("growwithhr-decision-brief.txt");
    const brief = await readFile((await download.path())!, "utf8");
    expect(brief).toContain("Decision owner (role): Operations lead");
    expect(brief).toContain("Review date: 2027-01-20");
    expect(brief).toContain("After action 1");
    expect(brief).toContain("Observed result: Median turnaround fell to 4 hours.");
    expect(brief).toContain("Decision after the trial: Keep the change");
    expect(posted).toEqual([]);
    await page.reload();
    await expect(page.getByLabel("Open a draft")).toHaveText("No drafts saved");
});

test("supports browser retention, selective deletion and clearing remaining device drafts", async ({ page }) => {
    await page.goto("/decision-review.html");
    const save = () => page.getByRole("button", { name: "Save decision", exact: true }).click();
    const select = page.getByLabel("Open a draft");
    await page.getByLabel("Decision question").fill("Madrid team design");
    await page.getByLabel("Keep this draft on this browser").check();
    await save();
    await expect(status(page)).toHaveText("Decision saved on this browser.");
    await page.getByRole("button", { name: "New decision" }).click();
    await page.getByLabel("Decision question").fill("Singapore reporting layers");
    await page.getByLabel("Keep this draft on this browser").check();
    await save();
    await page.reload();
    await expect(select.locator("option")).toHaveCount(3);
    await select.selectOption({ label: "Madrid team design" });
    await expect(page.getByLabel("Decision question")).toHaveValue("Madrid team design");
    page.once("dialog", dialog => dialog.dismiss());
    await page.getByRole("button", { name: "Delete this draft" }).click();
    await expect(select.locator("option")).toHaveCount(3);
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: "Delete this draft" }).click();
    await expect(select.locator("option")).toHaveCount(2);
    await expect(select.locator("option").filter({ hasText: "Madrid" })).toHaveCount(0);
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: "Clear all device drafts" }).click();
    await expect(select).toHaveText("No drafts saved");
    expect(await page.evaluate(key => localStorage.getItem(key), key)).toBeNull();
    await page.reload();
    await expect(select).toHaveText("No drafts saved");
});

test("does not silently overwrite tab conflicts or discard unsaved edits", async ({ page, context }) => {
    await page.goto("/decision-review.html");
    const save = () => page.getByRole("button", { name: "Save decision", exact: true }).click();
    const title = page.getByLabel("Decision question");
    const picker = page.getByLabel("Open a draft");
    await title.fill("Global expansion plan");
    await page.getByLabel("Keep this draft on this browser").check();
    await save();
    const second = await context.newPage();
    await second.goto("/decision-review.html");
    await second.getByLabel("Open a draft").selectOption({ label: "Global expansion plan" });
    await second.getByLabel("Decision question").fill("Global expansion plan edited elsewhere");
    await second.getByRole("button", { name: "Save decision", exact: true }).click();
    await title.fill("This tab's unsaved alternative");
    await save();
    await expect(error(page)).toHaveText(/another tab/);
    await expect(title).toHaveValue("This tab's unsaved alternative");
    await expect(picker.locator("option:checked")).toHaveText("Global expansion plan edited elsewhere");
    page.once("dialog", dialog => dialog.dismiss());
    await page.getByRole("button", { name: "New decision" }).click();
    await expect(title).toHaveValue("This tab's unsaved alternative");
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: "New decision" }).click();
    await expect(title).toHaveValue("");
    await picker.selectOption({ label: "Global expansion plan edited elsewhere" });
    await expect(title).toHaveValue("Global expansion plan edited elsewhere");
});

test("remains usable with malformed device state and does not interpret draft content as markup", async ({ page }) => {
    await page.addInitScript(key => localStorage.setItem(key, "{corrupt"), key);
    await page.goto("/decision-review.html");
    await expect(error(page)).toHaveText(/Couldn't read/);
    await expect(page.getByLabel("Keep this draft on this browser")).toBeDisabled();
    const text = '<img src="/review-inert-placeholder" alt="not an element">';
    await page.getByLabel("Decision question").fill(text);
    await page.getByRole("button", { name: "Save decision", exact: true }).click();
    await expect(page.getByLabel("Open a draft").locator("option:checked")).toHaveText(text);
    await expect(page.getByAltText("not an element")).toHaveCount(0);
    expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe("{corrupt");
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: "Clear all device drafts" }).click();
    await expect(page.getByLabel("Keep this draft on this browser")).toBeEnabled();
    await expect(page.getByLabel("Open a draft").locator("option:checked")).toHaveText(text);
});

test("mobile layout stays within the viewport and keyboard-entry focus follows actions", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/decision-review.html");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByRole("button", { name: "Add action" }).focus();
    await page.keyboard.press("Enter");
    await expect(heading(page, 1).getByLabel("Action name")).toBeFocused();
    await page.keyboard.type("Check approval turnaround");
    await page.getByLabel("Decision question").fill("Build a trial");
    await page.getByRole("button", { name: "Save decision", exact: true }).click();
    await expect(status(page)).toHaveText("Decision saved in this tab only.");
    const sizes = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(sizes[0]).toBe(sizes[1]);
    await heading(page, 1).getByRole("button", { name: "Remove action 1" }).click();
    await expect(page.getByRole("button", { name: "Add action" })).toBeFocused();
    await expect(page.getByText("No actions yet.")).toBeVisible();
});

test("does not send form data if its scripts cannot load", async ({ page }) => {
    await page.route(/\/js\/decision-review(?:-core)?\.js/, route => route.abort());
    await page.goto("/decision-review.html");
    await page.getByLabel("Decision question").fill("private-no-script-text");
    await page.getByLabel("Decision question").press("Enter");
    await page.getByRole("button", { name: "Save decision", exact: true }).click();
    expect(page.url()).not.toContain("private-no-script-text");
    expect(new URL(page.url()).search).toBe("");
});
