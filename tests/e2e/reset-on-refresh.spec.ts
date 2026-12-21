import { expect, test } from "@playwright/test";

async function acceptNextBeforeUnload(page) {
  page.once("dialog", async (dialog) => {
    expect(dialog.type()).toBe("beforeunload");
    await dialog.accept();
  });
}

test.describe("Confirmed reset on refresh", () => {
  test("Organization reloads the local draft but resets report credentials and output", async ({ page }) => {
    await page.goto("/organization-intelligence.html", { waitUntil: "networkidle" });

    await page.locator("#companyName").fill("Refresh Reset Co");
    await page.locator("#industry").fill("SaaS");
    await page.getByRole("button", { name: /Organization structure/i }).click();
    await page.locator("#departments").fill("Engineering, Finance, People");

    for (const [name, value] of Object.entries({
      Engineering: "clear-owner", Finance: "shared", People: "unclear"
    })) {
      await page.getByRole("combobox", { name: `Ownership for ${name}` }).selectOption(value);
    }
    // Return to Company context to edit a visible field before the debounce.
    await page.getByRole("button", { name: /Company context/i }).click();
    await page.locator("#companyName").fill("Refresh Stable Co");
    await page.evaluate(() => sessionStorage.setItem("growwithhr.organization.report", "{}"));

    await acceptNextBeforeUnload(page);
    await page.reload({ waitUntil: "networkidle" });

    await expect(page.locator("#companyName")).toHaveValue("Refresh Stable Co");
    await page.getByRole("button", { name: /Organization structure/i }).click();
    await expect(page.locator("#departments")).toHaveValue("Engineering, Finance, People");
    for (const [name, value] of Object.entries({
      Engineering: "clear-owner", Finance: "shared", People: "unclear"
    })) {
      await expect(page.getByRole("combobox", { name: `Ownership for ${name}` })).toHaveValue(value);
    }
    await expect(page.locator("#organizationAutosaveStatus")).toContainText("Saved progress restored");
    await page.locator("#departments").fill("finance, ENGINEERING, Operations");
    await expect(page.getByRole("combobox", { name: "Ownership for finance", exact: true })).toHaveValue("shared");
    await expect(page.getByRole("combobox", { name: "Ownership for ENGINEERING", exact: true })).toHaveValue("clear-owner");
    await expect(page.getByRole("combobox", { name: "Ownership for Operations", exact: true })).toHaveValue("dont-know");
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem("growwithhr.workspace"))).toBeNull();
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem("growwithhr.organization.report"))).toBeNull();
  });

  test("A recovered company's ownership draft remains scoped to that draft after refresh", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("growwithhr.organization.draft.v1:local", JSON.stringify({
        version: 1, values: { companyName: "Different local draft" }
      }));
      if (performance.getEntriesByType("navigation")[0]?.toJSON().type !== "reload") {
        sessionStorage.setItem("growwithhr.workspace", JSON.stringify({
          reportId: "GWHR-2026-1203-AA01",
          accessKey: "fictional-sentinel",
          companyName: "Recovered Company",
          companyData: { organization: { departments: ["Engineering"] } }
        }));
      }
    });

    await page.goto("/organization-intelligence.html");
    await expect(page.locator("#companyName")).toHaveValue("Recovered Company");
    await page.getByRole("button", { name: /Organization structure/i }).click();
    const ownership = page.getByRole("combobox", { name: "Ownership for Engineering" });
    await ownership.selectOption("founder");
    await expect(page.locator("#organizationAutosaveStatus")).toContainText("Saved automatically");

    await acceptNextBeforeUnload(page);
    await page.reload();
    await expect(page.locator("#companyName")).toHaveValue("Recovered Company");
    // The guided wizard starts at Company context after reload; reveal saved ownership.
    await page.getByRole("button", { name: /Organization structure/i }).click();
    await expect(ownership).toHaveValue("founder");
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem("growwithhr.workspace"))).toBeNull();
  });

  test("Compliance asks before refresh and clears saved assessment data", async ({ page }) => {
    await page.goto("/compliance-intelligence.html", { waitUntil: "networkidle" });
    await page.locator("#indiaReviewScope").selectOption("india");
    await page.getByRole("button", { name: "Start compliance review", exact: true }).click();

    await page.locator("#companyName").fill("Refresh Reset Compliance Co");
    await expect.poll(() =>
      page.evaluate(() => localStorage.getItem("growwithhr-advisory-briefing-v2"))
    ).not.toBeNull();

    await acceptNextBeforeUnload(page);
    await page.reload({ waitUntil: "networkidle" });

    await expect.poll(() =>
      page.evaluate(() => localStorage.getItem("growwithhr-advisory-briefing-v2"))
    ).toBeNull();
    await expect.poll(() =>
      page.evaluate(() => localStorage.getItem("growwithhr-report"))
    ).toBeNull();
    await expect(page.locator("#firstVisitActions")).toBeVisible();
  });
});
