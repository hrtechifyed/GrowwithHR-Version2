import { test, expect } from "@playwright/test";
import { blockThirdPartyAssets } from "./first-party-only";

test.beforeEach(async ({ page, baseURL }) => blockThirdPartyAssets(page, baseURL));

const path = "/global-work-design.html";
test.beforeEach(async ({ page }) => {
  // Keep the feature test independent of the shared site's decorative CDN assets.
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, route => {
    const host = new URL(route.request().url()).hostname;
    return /^(?:font|cloud.umami)/.test(host) ? route.abort() : route.continue();
  });
});
test("reviews fictional human, AI assisted, and automation tasks with current effort", async ({ page }) => {
  await page.goto(path);
  await page.getByRole("button", { name: "Add fictional tasks" }).click();
  await page.getByRole("button", { name: "Review work plan" }).click();
  const result = page.locator("#wd-work-result");
  await expect(result).toBeFocused();
  await expect(result.getByText("Human-led: 3 h/week", { exact: true })).toBeVisible();
  await expect(result.getByText("AI-assisted candidate: 4 h/week", { exact: true })).toBeVisible();
  await expect(result.getByText("Automation candidate: 2 h/week", { exact: true })).toBeVisible();
  await expect(result.getByText("Hours describe current effort on tasks in each group, not time saved.", { exact: false })).toBeVisible();
});
test("holds consequential or incomplete task plans for review and hides stale results", async ({ page }) => {
  await page.goto(path);
  const task = page.getByRole("group", { name: "Task 1" });
  await task.getByLabel("Task name").fill("Sensitive work");
  await task.getByLabel("Proposed way of working").selectOption("automate");
  await task.getByLabel("Data and decision sensitivity").selectOption("restricted");
  await page.getByRole("button", { name: "Review work plan" }).click();
  const result = page.locator("#wd-work-result");
  await expect(result.getByText("Automation candidate: no tasks", { exact: true })).toBeVisible();
  await expect(result.getByText("Needs review before any AI use: not estimated", { exact: true })).toBeVisible();
  await expect(result.getByText("Name the role responsible for human review.")).toBeVisible();
  await task.getByLabel("Human review role").fill("People Lead");
  await expect(result).toBeHidden();
  await task.getByLabel("Trial success criterion").fill("Compare reviewer outcomes");
  await page.getByRole("button", { name: "Review work plan" }).click();
  await expect(result.getByText("Sensitivity is restricted, consequential or not confirmed.")).toBeVisible();
});
test("maps RACI, flags overlapping decision rights and confines charters to valid decisions", async ({ page }) => {
  await page.goto(path);
  await page.getByRole("button", { name: "Add fictional decisions" }).click();
  await page.getByRole("button", { name: "Review role map" }).click();
  await expect(page.getByText("Overlapping decision rights: more than one Accountable role is named.")).toBeVisible();
  const charters = page.locator("#wd-charters");
  await expect(charters.getByRole("heading", { name: "Delivery Lead" })).toBeVisible();
  await expect(charters.getByText(/Approve new manager headcount/)).toHaveCount(0);
  const ambiguous = page.getByRole("group", { name: "Decision 2" });
  await ambiguous.getByLabel("Accountable").fill("Founder");
  await page.getByRole("button", { name: "Review role map" }).click();
  await expect(charters.getByText("Accountable: Approve new manager headcount", { exact: true })).toBeVisible();
});
test("preserves entered text as inert, never transmits it, reloads empty", async ({ page }) => {
  await page.goto(path);
  const sent: string[] = [];
  page.on("request", request => sent.push(request.url() + " " + request.postData()));
  const name = '<img src="wd-secret-marker" onerror="throw new Error(42)">';
  await page.getByLabel("Task name").fill(name);
  await page.getByRole("button", { name: "Add fictional tasks" }).click();
  await expect(page.getByRole("group", { name: "Task 1" }).getByLabel("Task name")).toHaveValue(name);
  await page.getByRole("button", { name: "Review work plan" }).click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  await expect(page.locator("img[src*=wd-secret-marker]")).toHaveCount(0);
  expect(sent.join(" ")).not.toContain("wd-secret-marker");
  await page.reload();
  await expect(page.getByLabel("Task name")).toHaveValue("");
});
test("keeps forms operable on phone width with validation, reset, and visible navigation", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(path);
  const main = page.locator(".wd-main");
  expect(await main.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  await page.getByRole("link", { name: "Role clarity", exact: true }).click();
  await expect(page).toHaveURL(/#role-plan/);
  await page.getByRole("button", { name: "Review role map" }).click();
  await expect(page.getByRole("alert")).toContainText("Enter a name for each decision");
  await expect(page.getByLabel("Decision or work outcome")).toBeFocused();
  await page.getByRole("button", { name: "Add a decision" }).click();
  await page.getByRole("group", { name: "Decision 2" }).getByLabel("Decision or work outcome").fill("Change approval limits");
  await page.getByRole("button", { name: "Review role map" }).click();
  await expect(page.getByText(/Missing decision owner/)).toBeVisible();
  await page.getByRole("button", { name: "Clear both plans" }).click();
  await expect(page.getByText("Both plans cleared.")).toBeVisible();
  await expect(page.getByLabel("Decision or work outcome")).toHaveValue("");
  await expect(page.locator("#wd-role-result")).toBeHidden();
});
