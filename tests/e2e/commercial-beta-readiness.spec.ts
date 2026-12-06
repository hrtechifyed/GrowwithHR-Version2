import { expect, test } from "@playwright/test";

test.describe("Commercial beta readiness", () => {
  test("homepage presents the free demo, two assessments and a guided pilot", async ({ page }) => {
    await page.goto("/index.html", { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { name: "Two assessments when you need more context." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Should I hire a manager yet?" })).toBeVisible();
    await expect(page.locator("#capabilities .ph-product-card")).toHaveCount(2);
    await expect(page.getByText("Founding Beta", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Explore the Founding Beta/i })).toHaveAttribute("href", "founding-beta.html");
    await expect(page.locator("body")).not.toContainText(/Decision scenario|Scenario comparisons|Model a Decision|subscribe now|pricing plans/i);
    await expect(page.getByRole("link", { name: /Analyze Organization & Growth/i })).toHaveAttribute("href", "organization-intelligence.html");
    await expect(page.locator("head link[rel=canonical]")).toHaveAttribute("href", "https://hrtechifyed.github.io/GrowwithHR-Version2/");
    await expect(page.getByText("Try either assessment for free", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: /Ask about a Founder Decision Review/i })).toHaveAttribute("href", "founding-beta.html?intent=founder-decision-review#betaRequest");
  });

  test("Founding Beta page provides a working request conversion path", async ({ page }) => {
    let captured: any = null;
    await page.route("**/api/beta-interest", async route => {
      captured = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true })
      });
    });

    await page.goto("/founding-beta.html?utm_source=linkedin&utm_medium=organic&utm_campaign=founding-beta", { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { name: /Use GrowWithHR on a real company question/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Organization & Growth", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "HR Compliance Readiness", exact: true })).toBeVisible();
    await expect(page.getByText("Founding Beta, not certification.")).toBeVisible();
    await expect(page.getByRole("link", { name: /Start free Organization assessment/i })).toHaveAttribute("href", "organization-intelligence.html");
    await expect(page.getByRole("link", { name: /Try HR Compliance Readiness/i }).first()).toHaveAttribute("href", "compliance-intelligence.html");
    await expect(page.getByText("Optional founder feedback")).toBeVisible();
    await expect(page.getByRole("link", { name: /Request a beta invite/i })).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/Secure complete-report delivery|checkout|pay now|subscribe now|pricing plans/i);

    await page.locator("#betaName").fill("Founder Test");
    await page.locator("#betaEmail").fill("founder@example.com");
    await page.locator("#betaCompany").fill("Example Growth Co");
    await page.locator("#betaEmployees").fill("150");
    await page.locator("#betaRole").selectOption({ label: "Founder / CEO" });
    await page.locator("#betaQuestion").fill("We are growing quickly and want to test whether ownership and management structure will keep up.");
    await page.getByRole("button", { name: /Share my company question/i }).click();

    await expect(page.locator("#betaStatus")).toContainText(/message has been shared with HRTechify/i);
    const betaFeedbackSpacing = await page.evaluate(() => {
      const button = document.querySelector("#betaSubmit")!.getBoundingClientRect();
      const confirmation = document.querySelector("#betaStatus")!.getBoundingClientRect();
      return confirmation.top - button.bottom;
    });
    expect(betaFeedbackSpacing, "Optional beta feedback should not crowd the submit button").toBeGreaterThanOrEqual(8);
    expect(captured?.company).toBe("Example Growth Co");
    expect(captured?.email).toBe("founder@example.com");
    expect(captured?.source).toBe("founding-beta");
    expect(captured?.utmSource).toBe("linkedin");
    expect(captured?.utmMedium).toBe("organic");
    expect(captured?.utmCampaign).toBe("founding-beta");
  });

  test("Visitors can start both free assessments without requesting an invite", async ({ page }) => {
    await page.goto("/founding-beta.html", { waitUntil: "networkidle" });
    await page.getByRole("link", { name: /Start free Organization assessment/i }).click();
    await expect(page).toHaveURL(/organization-intelligence\.html$/);
    await expect(page.locator("#organizationForm")).toBeVisible();

    await page.goto("/founding-beta.html", { waitUntil: "networkidle" });
    await page.getByRole("link", { name: /Try HR Compliance Readiness/i }).first().click();
    await expect(page).toHaveURL(/compliance-intelligence\.html$/);
    await expect(page.getByRole("button", { name: /Start compliance review/i }).first()).toBeVisible();
  });

  test("report feedback is optional and sends only a bounded anonymous answer", async ({ page }) => {
    let captured: Record<string, unknown> | null = null;
    await page.route("**/api/report-feedback", async route => {
      captured = route.request().postDataJSON();
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
    });
    await page.goto("/organization-structure-report.html", { waitUntil: "networkidle" });
    await page.waitForFunction(() => !!(window as any).GrowWithHRReportFeedback);
    await page.evaluate(() => {
      const summary = document.createElement("div");
      summary.className = "gwh-report-glimpse";
      document.querySelector("#screen-overview")?.appendChild(summary);
      (window as any).GrowWithHRReportFeedback.mount();
    });
    await expect(page.locator("#gwhReportFeedback")).toBeVisible();
    await page.locator('#gwhReportFeedback input[value="yes"]').check();
    await page.locator("#gwhFeedbackComment").fill("Clear and useful recommendations.");
    await page.getByRole("button", { name: "Share feedback" }).click();
    await expect(page.locator("#gwhReportFeedback")).toContainText("Thank you. Your feedback has been shared with HRTechify.");
    expect(captured).toEqual({
      product: "organization",
      rating: "yes",
      comment: "Clear and useful recommendations.",
      website: ""
    });
    await expect(page.locator("#gwhReportFeedbackForm")).toBeHidden();
  });

  test("feedback delivery failure does not claim success", async ({ page }) => {
    await page.route("**/api/report-feedback", async route => {
      await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "temporarily unavailable" }) });
    });
    await page.goto("/compliance-intelligence.html", { waitUntil: "networkidle" });
    await page.waitForFunction(() => !!(window as any).GrowWithHRReportFeedback);
    await page.evaluate(() => {
      const summary = document.createElement("div");
      summary.id = "personalReportGlimpse";
      document.body.appendChild(summary);
      (window as any).GrowWithHRReportFeedback.mount();
    });
    await page.locator('#gwhReportFeedback input[value="partly"]').check();
    await page.getByRole("button", { name: "Share feedback" }).click();
    await expect(page.locator("#gwhFeedbackStatus")).toContainText("Feedback could not be sent");
    await expect(page.locator("#gwhReportFeedbackForm")).toBeVisible();
  });

  test("beta buttons have comfortable separation and clear hierarchy on desktop and mobile", async ({ page }) => {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 850 });
      await page.goto("/founding-beta.html", { waitUntil: "networkidle" });
      const first = page.locator(".beta-hero .ph-actions > a.ph-primary");
      const second = page.locator(".beta-hero .ph-actions > a.ph-secondary");
      await expect(first).toBeVisible();
      await expect(second).toBeVisible();
      const spacing = await first.evaluate((el) => {
        const other = el.parentElement?.querySelector(".ph-secondary");
        if (!other) throw new Error("Secondary action missing");
        const main = el.getBoundingClientRect();
        const supporting = other.getBoundingClientRect();
        return {
          gap: supporting.top - main.bottom,
          primaryBackground: getComputedStyle(el).backgroundImage,
          secondaryBackground: getComputedStyle(other).backgroundImage
        };
      });
      expect(spacing.gap).toBeGreaterThanOrEqual(15);
      expect(spacing.primaryBackground).not.toBe(spacing.secondaryBackground);
      if (width === 390) {
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow).toBeLessThanOrEqual(2);
      }
    }
  });

  test("short More menu retains trust links while beta and report access stay reachable", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 850 });
    await page.goto("/founding-beta.html", { waitUntil: "networkidle" });
    await expect(page.locator('.site-nav-links > a[data-nav-key="sample"]')).toHaveAttribute("href", "sample-reports.html");
    await page.locator(".site-nav-more__toggle").click();
    const menu = page.locator("#siteMoreMenu");
    await expect(menu).toBeVisible();
    await expect(menu.locator("a")).toHaveCount(5);
    expect(await menu.locator("a").allTextContents()).toEqual([
      "About", "Security & Data", "Privacy", "Terms", "Sources & Methodology"
    ]);
    await expect(page.locator(".site-footer__nav").getByRole("link", { name: "My Reports" })).toHaveAttribute("href", "my-reports.html");
    await expect(page.locator(".site-footer__nav").getByRole("link", { name: "Founding Beta" })).toHaveAttribute("href", "founding-beta.html");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/founding-beta.html", { waitUntil: "networkidle" });
    await page.locator(".site-nav-toggle").click();
    await page.locator(".site-nav-more__toggle").click();
    await expect(page.locator("#siteMoreMenu a")).toHaveCount(5);
    await expect(page.locator("#siteMoreMenu")).toBeVisible();
  });

  test("Compliance public experience uses one product name end to end", async ({ page }) => {
    await page.goto("/compliance-intelligence.html", { waitUntil: "networkidle" });

    await expect(page).toHaveTitle(/HR Compliance Readiness/);
    await expect(page.getByRole("heading", { name: /See what needs attention before it becomes a compliance problem/i })).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/Executive Advisory Briefing|Generate my advisory|Building your advisory/i);

    await page.goto("/sample-advisory-report.html", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "HR Compliance Readiness Report", exact: true })).toBeVisible();
    await expect(page.locator("body")).not.toContainText("Executive Advisory Report");
  });
});
