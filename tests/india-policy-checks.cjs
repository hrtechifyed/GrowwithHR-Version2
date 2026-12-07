const { test } = require("node:test");
const assert = require("node:assert/strict");
const { state } = require("../js/india-review-scope.js");
const { india, buildBrief, compareDrafts } = require("../js/policy-review.js");

test("unknown, foreign, invalid and hostile inputs do not imply India", () => {
  for (const value of ["", null, undefined, "unknown", "outside", "USA", " India", "__proto__", "constructor", {}, 1]) {
    assert.equal(state(value).allowed, false);
    assert.equal(india(value), false);
  }
  assert.equal(state("india").allowed, true);
  assert.equal(state("mixed").allowed, true);
  assert.match(state("mixed").message, /Exclude other countries/);
});

test("neutral review excludes India evidence even if forged in inputs", () => {
  for (const policyScope of ["", "outside", "__proto__", undefined]) {
    const brief = buildBrief({ policyName: "General policy", policyScope, issue:"on" });
    assert.doesNotMatch(brief, /POSH|India-only|Official India sources|Marked available/);
    assert.match(brief, /To confirm/);
  }
  assert.equal(buildBrief({ policyName:"   " }), "");
});
test("mixed scope names only India evidence, distinguishing missing and reported present", () => {
  const brief = buildBrief({ policyName: "Safety", policyScope:"mixed", issue:"on" });
  assert.match(brief, /Exclude non-India operations/);
  assert.match(brief, /issue date: Marked available by reviewer/);
  assert.match(brief, /dissemination evidence: Not confirmed/);
  assert.match(brief, /does not determine legal applicability or certify compliance/);
});
test("comparison deduplicates and trims exact lines; missing draft is not evidence of no changes", () => {
  assert.deepEqual(compareDrafts(" Kept \r\nNew\nNew\n", "Kept\nOld "), {added:["New"],removed:["Old"]});
  assert.deepEqual(compareDrafts("same\r\n", "same"), {added:[],removed:[]});
  assert.equal(compareDrafts("new", ""), null);
  assert.equal(compareDrafts(false, "old"), null);
  assert.equal(buildBrief({policyName:"x".repeat(1000)}).split("\n")[0].length, 100);
});
