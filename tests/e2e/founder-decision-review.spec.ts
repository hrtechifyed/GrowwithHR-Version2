import { expect, test } from "@playwright/test";

test("pilot request is optional, correctly labeled and never takes payment", async ({ page }) => {
  let payload: Record<string, unknown> | null = null;
  await page.route("**/api/beta-interest", async route => {
    payload = route.request().postDataJSON();
    await route.fulfill({ json: { ok: true } });
  });

  await page.goto("/founding-beta.html?intent=founder-decision-review#betaRequest");
  await expect(page.getByRole("heading", {name: "Founder Decision Review", exact: true})).toBeVisible();
  await expect(page.getByText(/Nothing is charged when you send a request/)).toBeVisible();
  await expect(page.locator("#betaRequestType")).toHaveValue("founder-decision-review");

  await page.locator("#betaName").fill("Fictional Founder");
  await page.locator("#betaEmail").fill("founder@example.com");
  await page.locator("#betaCompany").fill("Sample Product Company");
  await page.locator("#betaQuestion").fill("We need to decide whether to add a delivery manager or delegate approvals.");
  await page.getByRole("button", {name: "Request a decision review"}).click();

  await expect(page.getByRole("status").filter({hasText: "Nothing has been charged."})).toBeVisible();
  expect(payload).toMatchObject({
    source: "founding-beta",
    requestType: "founder-decision-review",
    company: "Sample Product Company",
    question: "We need to decide whether to add a delivery manager or delegate approvals."
  });
  await expect(page.locator("#betaQuestion")).toHaveValue("");

  await page.locator("#betaRequestType").selectOption("founding-beta");
  await expect(page.getByRole("button", {name: "Share my company question"})).toBeVisible();
});
