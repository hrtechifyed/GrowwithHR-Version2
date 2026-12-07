import { test, expect } from "@playwright/test";
import { blockThirdPartyAssets } from "./first-party-only";

test.beforeEach(async ({ page, baseURL }) => blockThirdPartyAssets(page, baseURL));
import fs from "node:fs/promises";

for (const route of ["/compliance-intelligence.html", "/analyze-company.html?engine=compliance"]) {
  test(`India review must have an explicit in-scope selection on ${route}`, async ({page}) => {
    await page.goto(route);
    const scope = page.locator("#indiaReviewScope");
    const action = page.getByRole("button", { name:"Start compliance review", exact:true });
    const workspace = page.locator("#conversationWorkspace");
    await expect(action).toBeDisabled();
    for (const option of ["outside", "unknown"]) {
      await scope.selectOption(option);
      await expect(action).toBeDisabled();
      await expect(workspace).toBeHidden();
      await expect(page.getByRole("link", {name:"See tools for all leaders and founders"})).toBeVisible();
    }
    await scope.selectOption("mixed");
    await expect(action).toBeEnabled();
    await expect(page.locator("#indiaReviewStatus")).toContainText("Exclude other countries");
    await action.click();
    await expect(workspace).toBeVisible();
    await expect(page.locator("#indiaWorkspaceNotice")).toContainText("Exclude other countries");
  });
}

test("old saved review requires explicit India scope before resuming on mobile", async ({page}) => {
  await page.setViewportSize({width:360, height:780});
  await page.addInitScript(() => localStorage.setItem("growwithhr-advisory-briefing-v2", JSON.stringify({
    version:"2.1.0",started:true,completed:false,currentMoment:1,answers:{},lead:{},ui:{},updatedAt:new Date().toISOString()
  })));
  await page.goto("/compliance-intelligence.html");
  const resume = page.getByRole("button",{name:/Continue compliance review/});
  await expect(resume).toBeVisible();
  await expect(resume).toBeDisabled();
  await page.locator("#indiaReviewScope").selectOption("india");
  await resume.click();
  await expect(page.locator("#conversationWorkspace")).toBeVisible();
  await expect(page.locator("#indiaWorkspaceNotice")).toContainText("India operations only");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(2);
});

test("policy builder generates a local brief, compares text safely, and exports without storing or posting", async ({page}) => {
  await page.goto("/policy-review.html");
  const changedRequests: string[] = [];
  page.on("request", req => {
    if (req.method() !== "GET" || req.url().includes("TokenInClause")) changedRequests.push(req.url());
  });
  const form = page.locator("#policyReview");
  await expect(page.locator("#policyIndiaEvidence")).toBeHidden();
  await form.getByLabel("Policy name").fill("Remote work");
  await form.getByLabel("Current draft").fill("Approval by lead\n<script>TokenInClause</script>");
  await form.getByLabel("Previous draft").fill("Approval by HR");
  await form.getByRole("button", { name:"Prepare review brief" }).click();
  const output = page.locator("#policyOutput");
  await expect(output).toContainText("+ Approval by lead");
  await expect(output).toContainText("− Approval by HR");
  await expect(output).toContainText("<script>TokenInClause</script>");
  await expect(output.locator("script")).toHaveCount(0);
  await expect(output).not.toContainText("POSH");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button",{name:"Download brief (.txt)"}).click()
  ]);
  expect(download.suggestedFilename()).toBe("growwithhr-policy-review.txt");
  expect(await fs.readFile((await download.path())!, "utf8")).toContain("− Approval by HR");
  expect(await page.evaluate(() => [...Object.values(localStorage),...Object.values(sessionStorage)].join("|"))).not.toContain("TokenInClause");
  expect(changedRequests).toEqual([]);
});

test("mixed policy exposes India evidence only while confirmed; scope change and reset remove old output", async ({page}) => {
  await page.setViewportSize({width:320, height:700});
  await page.goto("/policy-review.html");
  const scope = page.locator("#policyScope");
  await page.getByLabel("Policy name").fill("Policy name");
  await scope.selectOption("mixed");
  await expect(page.locator("#policyScopeStatus")).toContainText("Do not include other countries");
  await page.getByRole("checkbox", {name:/Current version/}).check();
  const submit = page.getByRole("button", { name:"Prepare review brief" });
  await submit.click();
  await expect(page.locator("#policyOutput")).toContainText("Marked available by reviewer");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(2);
  await scope.selectOption("outside");
  await expect(page.locator("#policyIndiaEvidence")).toBeHidden();
  await expect(page.locator("#policyResult")).toBeHidden();
  await submit.click();
  await expect(page.locator("#policyOutput")).not.toContainText("India");
  await scope.selectOption("india");
  await expect(page.getByRole("checkbox",{name:/Current version/})).not.toBeChecked();
  await page.getByRole("button",{name:"Clear this review"}).click();
  await expect(scope).toHaveValue("");
  await expect(page.locator("#policyResult")).toBeHidden();
  await expect(page.getByLabel("Policy name")).toHaveValue("");
});

test("policy fields are never submitted if the policy script fails to load", async ({page}) => {
  await page.route("**/js/policy-review.js?*", route => route.abort());
  await page.goto("/policy-review.html");
  const navigations: string[] = [];
  page.on("request", request => {
    if (request.isNavigationRequest() || request.method() !== "GET") navigations.push(request.url());
  });
  await page.getByLabel("Policy name").fill("No network submission");
  await page.getByRole("button", {name:"Prepare review brief"}).click();
  await expect(page.locator("#policyResult")).toBeHidden();
  expect(navigations).toEqual([]);
});
