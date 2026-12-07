import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const studio = require("../js/decision-scenario-studio.js");

const current = { employees: 100, managers: 10, layers: 3, locations: 1, capabilityCoverage: 85 };
assert.deepEqual(studio.presetFromCurrent(current, studio.PRESETS.conservative), {
  employees: 115, managers: 11, layers: 3, locations: 1, capabilityCoverage: 80
});
assert.deepEqual(studio.presetFromCurrent(current, studio.PRESETS.growth), {
  employees: 140, managers: 13, layers: 4, locations: 2, capabilityCoverage: 75
});

const outcome = studio.compare({
  current,
  conservative: { employees: 115, managers: 11, layers: 3, locations: 1, capabilityCoverage: 80 },
  growth: { employees: 140, managers: 12, layers: 4, locations: 2, capabilityCoverage: 70 }
}, 1000000, "INR");

assert.equal(outcome.error, undefined);
assert.match(outcome.growth.structure, /Manager capacity grows more slowly than workforce size/);
assert.match(outcome.growth.workforce, /declines by 15 percentage points/i);
assert.ok(outcome.growth.compliance.some((item) => /Operating-location change/i.test(item)));
assert.ok(outcome.growth.compliance.some((item) => /Headcount change/i.test(item)));
assert.equal(outcome.current.peopleCost, 100000000);
assert.equal(outcome.growth.peopleCost, 140000000);
assert.equal(outcome.growth.costDelta, 40000000);

const html = fs.readFileSync(path.resolve("decision-scenario-studio.html"), "utf8");
assert.match(html, /Decision Scenario Studio/i);
assert.match(html, /data-field="employees"/);
assert.match(html, /data-field="capabilityCoverage"/);
assert.match(html, /does not forecast business outcomes/i);
assert.match(html, /not external benchmarks or forecasts/i);

const shell = fs.readFileSync(path.resolve("js/site-shell.js"), "utf8");
assert.doesNotMatch(shell, /label: "Model a Decision"/);
assert.doesNotMatch(shell, /key: "scenario-studio"/);

const hub = fs.readFileSync(path.resolve("intelligence-hub.html"), "utf8");
assert.doesNotMatch(hub, /Open Scenario Studio/);
assert.doesNotMatch(hub, /DECISION SCENARIO STUDIO/);

console.log("Decision Scenario Studio checks passed.");
const runtime = fs.readFileSync(path.resolve("js/decision-scenario-studio.js"), "utf8");
assert.doesNotMatch(runtime, /< 60|< 80|>= 20/);

const founderCurrent = { employees: 12, managers: 0, layers: 0, locations: 1, capabilityCoverage: 90 };
const founderGrowth = studio.presetFromCurrent(founderCurrent, studio.PRESETS.growth);
assert.equal(founderGrowth.managers, 0);
assert.equal(founderGrowth.layers, 1);
const founderOutcome = studio.compare({
  current: founderCurrent,
  conservative: studio.presetFromCurrent(founderCurrent, studio.PRESETS.conservative),
  growth: founderGrowth
}, null, "INR");
assert.equal(founderOutcome.error, undefined);
assert.equal(founderOutcome.growth.scenarioRatio, null);
assert.match(founderOutcome.growth.structure, /without adding people-manager roles/i);
assert.doesNotMatch(runtime, /notice\.innerHTML/);

assert.match(studio.compare({
  current: { employees: 12.5, managers: 1, layers: 1, locations: 1, capabilityCoverage: 90 },
  conservative: { employees: 13, managers: 1, layers: 1, locations: 1, capabilityCoverage: 90 },
  growth: { employees: 14, managers: 1, layers: 1, locations: 1, capabilityCoverage: 90 }
}, null, "INR").error, /whole numbers/i);
assert.match(studio.compare({
  current,
  conservative: studio.presetFromCurrent(current, studio.PRESETS.conservative),
  growth: studio.presetFromCurrent(current, studio.PRESETS.growth)
}, -1, "INR").error, /0 or greater/i);

const financialCases = {
  current: { employees: 50 },
  conservative: { employees: 75 },
  growth: { employees: 100 }
};
const assumptions = { currency: "INR", locale: "en-IN", pay: 800_000, employerRate: 15, cash: 200_000_000, otherNetCash: 3_000_000 };
const finance = (override = {}) => studio.compareFinance(financialCases, { ...assumptions, ...override });
const comparison = finance();
assert.equal(comparison.currency, "INR");
assert.equal(comparison.locale, "en-IN");
assert.equal(comparison.scenarios.current.basePayroll, 40_000_000);
assert.equal(comparison.scenarios.current.annualPeopleCost, 46_000_000);
assert.equal(comparison.scenarios.growth.annualPeopleCost, 92_000_000);
assert.equal(comparison.scenarios.growth.delta, 46_000_000);
assert.equal(comparison.scenarios.growth.monthlyBurn, 92_000_000 / 12 + 3_000_000);
assert.ok(Math.abs(comparison.scenarios.growth.runway - 18.75) < 1e-10);
assert.ok(Math.abs(finance({ growthPay: 900_000 }).scenarios.growth.annualPeopleCost - 103_500_000) < 1e-6);
assert.equal(finance({ conservativePay: 0 }).scenarios.conservative.annualPeopleCost, 0);
assert.equal(finance({ employerRate: null }).scenarios.growth.basePayroll, 80_000_000);
assert.equal(finance({ employerRate: null }).scenarios.growth.annualPeopleCost, null);
assert.equal(finance({ otherNetCash: "" }).scenarios.current.runway, null);
assert.equal(finance({ pay: "" }).scenarios.current.runway, null);
assert.equal(finance({ cash: 0 }).scenarios.current.runway, 0);
assert.equal(finance({ pay: 0, otherNetCash: 0 }).scenarios.current.monthlyBurn, 0);
assert.equal(finance({ pay: 0, otherNetCash: 0 }).scenarios.current.runway, null);
assert.equal(finance({ otherNetCash: -50_000_000 }).scenarios.current.runway, null);
assert.equal(finance({ pay: 0, otherNetCash: -1 }).scenarios.current.monthlyBurn, -1);
assert.equal(finance({ pay: 0, otherNetCash: 1 }).scenarios.current.runway, 200_000_000);
assert.match(finance({ cash: -1 }).error, /0 or greater/i);
assert.match(finance({ employerRate: -1 }).error, /0 or greater/i);
assert.match(finance({ attritionRate: 101 }).error, /between 0 and 100/);
assert.match(finance({ pay: Infinity }).error, /finite/);
assert.match(finance({ currency: "" }).error, /currency/i);
assert.match(finance({ currency: "<script>" }).error, /currency/i);
assert.match(finance({ pay: Number.MAX_SAFE_INTEGER }).error, /exceeds/i);
assert.match(studio.compareFinance({ current: { employees: 0 } }, assumptions).error, /headcount/i);
assert.deepEqual(studio.compareFinance(financialCases), { active: false });
const talentEconomics = finance({ revenue: 300_000_000, attritionRate: 8, replacementCost: 250_000 });
assert.equal(talentEconomics.scenarios.current.revenuePerEmployee, 6_000_000);
assert.equal(talentEconomics.scenarios.growth.revenuePerEmployee, 3_000_000);
assert.equal(talentEconomics.scenarios.growth.assumedDepartures, 8);
assert.equal(talentEconomics.scenarios.growth.annualReplacementCost, 2_000_000);
assert.equal(talentEconomics.scenarios.growth.runway, comparison.scenarios.growth.runway);
assert.equal(finance({ attritionRate: 0, replacementCost: 100_000 }).scenarios.current.annualReplacementCost, 0);
assert.equal(finance({ attritionRate: 0 }).scenarios.current.annualReplacementCost, null);
for (const row of [outcome.current, outcome.conservative, outcome.growth]) {
  assert.doesNotMatch(row.compliance.join(" "), /India|POSH|HR Compliance Readiness/);
}
console.log("Decision Scenario Studio finance arithmetic, boundaries and jurisdiction checks passed.");
