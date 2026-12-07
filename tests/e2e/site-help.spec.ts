import { expect, test } from "@playwright/test";
import { blockThirdPartyAssets } from "./first-party-only";

test.beforeEach(async ({ page, baseURL }) => blockThirdPartyAssets(page, baseURL));

test("public site guide opens on request, answers with sources, and restores focus on Escape", async ({ page }) => {
  await page.setViewportSize({width: 1280,height:800});
  await page.goto("/index.html");
  const trigger=page.getByRole("button",{name:"Site help",exact:true});
  const panel=page.getByRole("region",{name:"GrowWithHR site guide"});
  await expect(trigger).toBeVisible();
  await expect(trigger).not.toBeFocused();
  await expect(panel).toBeHidden();
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded","true");
  await expect(panel.getByRole("button",{name:"Close site guide"})).toBeFocused();
  await panel.getByRole("button",{name:"Who is Anurag Sinha?"}).click();
  await expect(panel.getByRole("status")).toContainText("founder of HRTechify");
  await expect(panel.getByRole("link",{name:"Read the About page"})).toHaveAttribute("href","more-info.html#about");
  const input=panel.getByRole("searchbox",{name:"Ask a question"});
  await expect(input).toBeFocused();
  await input.fill("What does HRTechify do?");
  await input.press("Enter");
  await expect(panel.getByRole("status")).toContainText("People • Technology • Growth");
  await input.fill("show me");
  await input.press("Enter");
  await expect(panel.getByRole("link",{name:"About HRTechify"})).toBeVisible();
  await input.press("Escape");
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
});
test("narrow mobile guide fits screen, refuses private data and doesn’t load on My Reports", async ({ page }) => {
  await page.setViewportSize({width:320,height:570});
  await page.goto("/founder-toolkit.html");
  const trigger=page.getByRole("button",{name:"Site help",exact:true});
  await trigger.click();
  const panel=page.getByRole("region",{name:"GrowWithHR site guide"});
  const bounded=await panel.evaluate((e)=>{
    const r=e.getBoundingClientRect();
    return r.left>=0 && r.top>=0 && r.bottom<=innerHeight && r.right<=innerWidth;
  });
  expect(bounded).toBe(true);
  const q=panel.getByRole("searchbox",{name:"Ask a question"});
  await q.fill("What is Anurag's home address?");
  await q.press("Enter");
  await expect(panel.getByRole("status")).toContainText("only discuss public site information");
  await expect(panel).not.toContainText("home address");
  await expect(q).toBeEmpty();
  await q.fill("What is the weather?");
  await q.press("Enter");
  await expect(panel.getByRole("status")).toContainText("don’t have a verified answer");
  await page.goto("/my-reports.html");
  await expect(trigger).toHaveCount(0);
});


test("typed help queries stay on the page and are cleared after answering", async ({ page }) => {
  await page.goto("/index.html");
  await page.getByRole("button", { name: "Site help" }).click();
  const requests: string[] = [];
  page.on("request", req => requests.push(req.url() + " " + (req.postData() ?? "")));
  const testQuestion = "How can I calculate cash runway? SyntheticQA112";
  const input = page.getByRole("searchbox", { name: "Ask a question" });
  await input.fill(testQuestion);
  await input.press("Enter");
  const panel = page.getByRole("region", { name: "GrowWithHR site guide" });
  await expect(panel.getByRole("link", { name: /scenario studio/i })).toBeVisible();
  await expect(input).toBeEmpty();
  await expect(page).toHaveURL(/\/index\.html$/);
  expect(requests.some(value => value.includes("SyntheticQA112"))).toBe(false);
  expect(await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage))).not.toContain("SyntheticQA112");
});
