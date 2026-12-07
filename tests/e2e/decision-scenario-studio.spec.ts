import { test, expect } from '@playwright/test';
import { blockThirdPartyAssets } from "./first-party-only";

test.beforeEach(async ({ page, baseURL }) => blockThirdPartyAssets(page, baseURL));

test('Decision Scenario Studio generates editable scenarios and compares them', async ({ page }) => {
  await page.goto('/decision-scenario-studio.html');

  await expect(page.getByRole('heading', { name: /See how a company decision could/i })).toBeVisible();
  await page.getByRole('button', { name: 'Load fictional example' }).click();

  await expect(page.getByLabel('Current employees')).toHaveValue('120');
  await expect(page.getByLabel('Conservative employees')).toHaveValue('138');
  await expect(page.getByLabel('Growth employees')).toHaveValue('168');
  await expect(page.getByLabel('Growth operating locations')).toHaveValue('2');

  await page.getByLabel('Growth employees').fill('180');
  await page.getByRole('button', { name: /Compare scenarios/i }).click();

  const results = page.locator('#scenarioResults');
  await expect(results).toBeVisible();
  await expect(results).toContainText('50% employees vs Current');
  await expect(results).toContainText('Manager capacity grows more slowly than workforce size');
  await expect(results).toContainText('Operating-location change');
  await expect(results).toContainText('Critical capability coverage declines');
});

test('Decision Scenario Studio reuses known Company Workspace baseline facts without inventing capability coverage', async ({ page }) => {
  await page.goto('/decision-scenario-studio.html');
  await page.evaluate(() => {
    sessionStorage.setItem('growwithhr.workspace', JSON.stringify({
      reportId: 'GWHR-TEST-001',
      accessKey: 'TEST-CODE',
      companyName: 'Scenario Fixture Ltd',
      companyData: {
        shared: { employees: 240 },
        workforce: { totalEmployees: 240 },
        geography: { operatingLocationCount: 3 },
        organization: {
          peopleManagerCount: 24,
          reportingLevels: 4,
          locations: 3
        }
      }
    }));
  });
  await page.reload();

  await expect(page.locator('#scenarioReuseNotice')).toContainText('Scenario Fixture Ltd');
  await expect(page.getByLabel('Current employees')).toHaveValue('240');
  await expect(page.getByLabel('Current people managers')).toHaveValue('24');
  await expect(page.getByLabel('Current reporting layers')).toHaveValue('4');
  await expect(page.getByLabel('Current operating locations')).toHaveValue('3');
  await expect(page.getByLabel('Current critical capability coverage')).toHaveValue('');

  await page.getByRole('button', { name: 'Generate starting scenarios' }).click();
  await expect(page.locator('#scenarioError')).toContainText('Complete the five Current values');
  await expect(page.locator('#scenarioResults')).toBeHidden();
});

test('compares global workforce costs and cash runway using only typed assumptions', async ({ page }) => {
  await page.goto('/decision-scenario-studio.html');
  await page.getByRole('button', { name: 'Load fictional example' }).click();
  await page.getByText('Optional: workforce costs and cash runway').click();
  await page.getByLabel('Planning currency').selectOption('USD');
  await page.getByLabel('Number format').selectOption('en-US');
  await page.getByLabel('Average annual pay per employee', { exact: true }).fill('75000');
  await page.getByLabel('Additional employer costs (%)').fill('20');
  await page.getByLabel('Available cash', { exact: true }).fill('3600000');
  await page.getByLabel('Other monthly net cash outflow').fill('100000');
  await page.getByLabel('Annual pay per employee: Growth override').fill('90000');
  await page.getByText('Optional: productivity and attrition assumptions').click();
  await page.getByLabel('Annual revenue held constant').fill('24000000');
  await page.getByLabel('Annual attrition assumption (%)').fill('5');
  await page.getByLabel('Cost per replacement').fill('20000');
  await page.getByRole('button', { name: /Compare scenarios/i }).click();

  const table = page.getByRole('region', { name: 'Financial comparison by scenario' });
  const row = (label: string) => table.getByRole('row', { name: new RegExp(label) });
  await expect(table).toBeVisible();
  await expect(row('Annual base payroll').getByRole('cell')).toHaveText([/USD\s+9,000,000\.00/, /USD\s+10,350,000\.00/, /USD\s+15,120,000\.00/]);
  await expect(row('Annual people cost incl').getByRole('cell').last()).toHaveText(/USD\s+18,144,000\.00/);
  await expect(row('Monthly cash burn').getByRole('cell').last()).toHaveText(/USD\s+1,612,000\.00/);
  await expect(row('Illustrative cash runway').getByRole('cell')).toHaveText(['3.6 months', '3.17 months', '2.23 months']);
  await expect(row('Annual revenue per employee').getByRole('cell').first()).toHaveText(/USD\s+200,000\.00/);
  await expect(row('Annual replacement cost').getByRole('cell').last()).toHaveText(/USD\s+168,000\.00/);
  await expect(page.locator('#scenarioSummaryGrid')).not.toContainText(/Indian operations|POSH|India-specific/);

  await page.getByLabel('Number format').selectOption('de-DE');
  await expect(table).toBeHidden();
  await page.getByRole('button', { name: /Compare scenarios/i }).click();
  await expect(row('Annual base payroll').getByRole('cell').first()).toHaveText(/9\.000\.000,00\s+USD/);
  await page.getByLabel('Planning currency').selectOption('EUR');
  await expect(page.getByLabel('Average annual pay per employee', { exact: true })).toHaveValue('75000');
  await page.getByRole('button', { name: /Compare scenarios/i }).click();
  await expect(row('Annual base payroll').getByRole('cell').first()).toHaveText(/9\.000\.000,00\s+EUR/);
  await page.reload();
  await page.getByText('Optional: workforce costs and cash runway').click();
  await expect(page.getByLabel('Average annual pay per employee', { exact: true })).toHaveValue('');
  await expect(table).toBeHidden();
});

test('keeps financial unknowns unknown; surfaces missing currency and invalid assumptions', async ({ page }) => {
  await page.goto('/decision-scenario-studio.html');
  await page.getByRole('button', { name: 'Load fictional example' }).click();
  await page.getByText('Optional: workforce costs and cash runway').click();
  await page.getByLabel('Average annual pay per employee', { exact: true }).fill('1000');
  const compare = page.getByRole('button', { name: /Compare scenarios/i });
  await compare.click();
  await expect(page.getByRole('alert')).toContainText('Choose a planning currency');
  await expect(page.locator('#scenarioResults')).toBeHidden();
  await page.getByLabel('Planning currency').selectOption('INR');
  await page.getByLabel('Number format').selectOption('en-IN');
  await page.getByLabel('Available cash', { exact: true }).fill('-1');
  await compare.click();
  await expect(page.getByRole('alert')).toContainText('Available cash must be 0 or greater');
  await page.getByLabel('Available cash', { exact: true }).fill('10000000');
  await compare.click();

  const table = page.getByRole('region', { name: 'Financial comparison by scenario' });
  await expect(table.getByRole('row', { name: /Annual base payroll/ }).getByRole('cell').first()).toHaveText(/INR\s+1,20,000\.00/);
  await expect(table.getByRole('row', { name: /Illustrative cash runway/ }).getByRole('cell')).toHaveText(['Not estimated', 'Not estimated', 'Not estimated']);
  await page.getByLabel('Additional employer costs (%)').fill('0');
  await page.getByLabel('Other monthly net cash outflow').fill('-100000');
  await compare.click();
  await expect(table.getByRole('row', { name: /Illustrative cash runway/ }).getByRole('cell')).toHaveText(['No positive burn in this model', 'No positive burn in this model', 'No positive burn in this model']);
  await page.getByLabel('Available cash', { exact: true }).fill('0');
  await page.getByLabel('Other monthly net cash outflow').fill('0');
  await compare.click();
  await expect(table.getByRole('row', { name: /Illustrative cash runway/ }).getByRole('cell')).toHaveText(['0 months', '0 months', '0 months']);
});

test('finance comparison on mobile scrolls within its region, not the page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/decision-scenario-studio.html');
  await page.getByRole('button', { name: 'Load fictional example' }).click();
  await page.getByText('Optional: workforce costs and cash runway').click();
  await page.getByLabel('Planning currency').selectOption('SGD');
  await page.getByLabel('Average annual pay per employee', { exact: true }).fill('54000');
  await page.getByRole('button', { name: /Compare scenarios/i }).click();
  const wrap = page.getByRole('region', { name: 'Financial comparison by scenario' });
  await expect(wrap).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await wrap.focus();
  await expect(wrap).toBeFocused();
  const scroll = await wrap.evaluate((element) => {
    element.scrollLeft = element.scrollWidth;
    return element.scrollLeft;
  });
  expect(scroll).toBeGreaterThan(0);
});
