import { devices, expect, test, type Page } from "@playwright/test";
import { blockThirdPartyAssets } from "./first-party-only";

test.beforeEach(async ({ page, baseURL }) => blockThirdPartyAssets(page, baseURL));
import { readFile } from "node:fs/promises";

test.use({ locale: "en-US" });
const path = "/global-board-readiness.html";

async function fillReference(page: Page) {
  await page.getByLabel("Your organization’s value").fill("12.5");
  await page.getByLabel("Reference value").fill("8.75");
  await page.getByLabel("Source or publication title").fill("Sample peer report, table 4");
  await page.getByLabel("Peer scope").fill("50–99 organization size, regional software companies");
  await page.getByLabel("Reference period / date").fill("Calendar year 2025");
  await page.getByLabel("Comparison limitations").fill("Excludes contractors");
  await page.getByRole("checkbox", { name: /I used comparable/ }).check();
}

test("board brief handles unreviewed, evidence and gap states; local export, reset and privacy", async ({ page }) => {
  await page.goto(path);
  const requests: string[] = [];
  page.on("request", req => requests.push(req.method() + " " + req.url() + " " + (req.postData() || "")));
  const backup = page.getByRole("group", { name: "Critical-role backup" });
  await backup.getByLabel("Review status").selectOption("evidence");
  await page.getByRole("button", { name: "Generate board brief" }).click();
  await expect(page.getByRole("alert").first()).toHaveText(/Add an evidence note.*Critical-role backup/);
  await expect(backup.getByLabel("Evidence or gap note")).toBeFocused();
  await expect(page.getByRole("heading", { name: "Board discussion brief" })).toBeHidden();
  await backup.getByLabel("Evidence or gap note").fill("Confirmed <handover> documented");
  await page.getByRole("group", { name: "Succession planning" }).getByLabel("Review status").selectOption("gap");
  await page.getByRole("button", { name: "Generate board brief" }).click();
  const brief = page.getByRole("region", { name: "Board discussion brief" });
  await expect(brief).toBeFocused();
  await expect(brief).toContainText("5 of six areas");
  await expect(brief).toContainText("Confirmed <handover> documented");
  await expect(brief).toContainText("Succession planning · Gap identified");
  await expect(brief).toContainText("People documentation · Not reviewed");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download text brief" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("growwithhr-board-discussion-brief.txt");
  expect(await readFile((await file.path())!, "utf8")).toContain("Not reviewed");
  expect(requests.some(req => /Confirmed|handover|^POST|^PUT|^PATCH/i.test(req))).toBe(false);
  await backup.getByLabel("Evidence or gap note").fill("Changed");
  await expect(brief).toBeHidden();
  await page.getByRole("button", { name: "Clear board inputs" }).click();
  await expect(backup.getByLabel("Evidence or gap note")).toHaveValue("");
  await expect(backup.getByLabel("Review status")).toHaveValue("unreviewed");
  await page.reload();
  await expect(backup.getByLabel("Evidence or gap note")).toHaveValue("");
});

test("benchmark requires comparable definitions and provenance; correct percentage-point delta and reset", async ({ page }) => {
  await page.goto(path + "#industry-comparisons");
  await page.getByLabel("Metric", { exact: true }).selectOption("attrition");
  await expect(page.getByRole("status").filter({ hasText: "Departures divided by average headcount" })).toBeVisible();
  await fillReference(page);
  const compareButton = page.getByRole("button", { name: "Compare values" });
  await page.getByRole("checkbox", { name: /I used comparable/ }).uncheck();
  await compareButton.click();
  await expect(page.getByRole("alert").last()).toHaveText(/Confirm that both/);
  await page.getByRole("checkbox", { name: /I used comparable/ }).check();
  await page.getByLabel("Peer scope").fill("");
  await compareButton.click();
  await expect(page.getByRole("alert").last()).toHaveText(/peer scope/);
  await fillReference(page);
  await compareButton.click();
  const result = page.getByRole("region", { name: "Reference comparison" });
  await expect(result).toBeFocused();
  await expect(result).toContainText("3.75 percentage points above");
  await expect(result).toContainText("Sample peer report, table 4");
  await expect(result).toContainText("does not establish an industry percentile");
  await page.getByRole("button", { name: "Clear comparison" }).click();
  await expect(result).toBeHidden();
  await expect(page.getByLabel("Metric", { exact: true })).toHaveValue("");
});

test("mobile has no horizontal overflow and explicitly separates India compliance", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ ...devices["iPhone SE"], locale: "en-US", baseURL });
  try {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Board Readiness & Benchmarks" })).toBeVisible();
    await expect(page.getByRole("link", { name: "India HR Compliance Readiness", exact: true })).toHaveAttribute("href", "compliance-intelligence.html");
    await page.getByRole("link", { name: "Compare a benchmark" }).click();
    await page.getByLabel("Metric", { exact: true }).selectOption("peopleCost");
    await expect(page.getByLabel("Same currency for both values")).toBeVisible();
    await fillReference(page);
    await page.getByRole("button", { name: "Compare values" }).click();
    await expect(page.getByRole("alert").last()).toHaveText(/same currency/);
    await page.getByLabel("Same currency for both values").selectOption("EUR");
    await page.getByRole("button", { name: "Compare values" }).click();
    await expect(page.getByRole("region", { name: "Reference comparison" })).toContainText("3.75 EUR above");
    const layout = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, viewport: window.innerWidth }));
    expect(layout.content).toBeLessThanOrEqual(layout.viewport);
  } finally {
    await page.close();
  }
});

test("no JavaScript cannot submit private values in a query string", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  try {
    await page.goto(path);
    await expect(page.getByText("These local tools need JavaScript.", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Compare values" })).toBeDisabled();
    await page.getByLabel("Source or publication title").fill("private testing notes");
    await page.getByLabel("Source or publication title").press("Enter");
    await expect(page).toHaveURL(new RegExp(path + "$"));
  } finally {
    await page.close();
  }
});
