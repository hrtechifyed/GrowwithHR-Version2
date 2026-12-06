import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test.describe("founder decision demo", () => {
  test("lets a founder compare and take away a local brief", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", request => {
      if (request.method() !== "GET") requests.push(request.url());
    });
    await page.goto("/index.html");

    await page.getByRole("link", { name: "Try the founder demo" }).click();
    await expect(page).toHaveURL(/#founder-decision-demo$/);
    const demo = page.locator("#founder-decision-demo");
    await expect(demo.getByRole("heading", { name: "Should I hire a manager yet?" })).toBeVisible();
    await expect(demo.getByRole("heading", { name: "Delegate approvals first" })).toBeVisible();
    await expect(demo.getByText("₹1,25,000/mo", { exact: true })).toBeVisible();
    await demo.getByLabel("Main bottleneck").selectOption("coaching");
    await expect(demo.getByRole("button", { name: "Copy decision brief" })).toBeDisabled();
    await demo.getByRole("button", { name: "Compare options" }).click();
    await expect(demo.getByRole("heading", { name: "Pilot a broader remit for the lead" })).toBeVisible();

    await demo.getByLabel("Existing team lead").selectOption("none");
    await demo.getByText("Adjust monthly cost assumptions").click();
    await demo.getByLabel("Budget for extra payroll (₹)").fill("160000");
    await demo.getByRole("button", { name: "Compare options" }).click();
    await expect(demo.getByRole("heading", { name: "Scope a dedicated manager" })).toBeVisible();

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      demo.getByRole("button", { name: "Download .txt" }).click()
    ]);
    expect(download.suggestedFilename()).toBe("growwithhr-founder-decision-brief.txt");
    const content = await readFile((await download.path())!, "utf8");
    expect(content).toContain("₹1,60,000");
    expect(content).toContain("Scope a dedicated manager");
    expect(content).toContain("REVISIT IF");
    expect(requests.filter(url => /api\/.*(?:send|contact|interest|report)/.test(url))).toEqual([]);

    await expect(demo.getByRole("link", { name: "Ask about a Founder Decision Review" })).toHaveAttribute("href", "founding-beta.html?intent=founder-decision-review#betaRequest");
    await demo.getByRole("button", { name: "Reset example" }).click();
    await expect(demo.getByRole("heading", { name: "Delegate approvals first" })).toBeVisible();
    await expect(demo.getByLabel("Existing team lead")).toHaveValue("ready");
  });

  test("offers selectable brief text when clipboard access is unavailable", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
    await page.goto("/index.html#founder-decision-demo");
    const demo = page.locator("#founder-decision-demo");
    await demo.getByRole("button", { name: "Copy decision brief" }).click();
    const text = demo.getByRole("textbox", { name: "Decision brief to copy" });
    await expect(text).toBeFocused();
    await expect(text).toHaveValue(/GROWWITHHR \| FOUNDER DECISION BRIEF/);
    await expect(demo.getByRole("status")).toContainText("Copy the selected text");
  });

  test("rejects invalid costs, handles unknowns and keeps a narrow layout usable", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("/index.html#founder-decision-demo");
    const demo = page.locator("#founder-decision-demo");
    await demo.getByText("Adjust monthly cost assumptions").click();
    await demo.getByLabel("Budget for extra payroll (₹)").fill("-1");
    await demo.getByRole("button", { name: "Compare options" }).click();
    await expect(demo.getByRole("alert")).toContainText("Enter a whole rupee amount");
    await expect(demo.getByRole("button", { name: "Download .txt" })).toBeDisabled();
    await demo.getByLabel("Budget for extra payroll (₹)").fill("100000");
    await demo.getByLabel("Main bottleneck").selectOption("unknown");
    await demo.getByRole("button", { name: "Compare options" }).click();
    await expect(demo.getByRole("heading", { name: "Diagnose the bottleneck before adding headcount" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  });
});
