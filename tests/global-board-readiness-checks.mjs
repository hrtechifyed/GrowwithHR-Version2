import assert from "node:assert/strict";
import test from "node:test";
import boardTools from "../js/global-board-readiness.js";
const { areas, buildBoard, printableBoard, compare } = boardTools;

const benchmark = Object.freeze({
  metric: "attrition", company: "12.5", reference: "9", source: "Survey A, table 4",
  scope: "50–99 employees, software, market XYZ", period: "Full year 2025",
  limitations: "Survey participants only; excludes contractors", comparable: true
});

test("all unanswered board areas stay open, with no manufactured score", () => {
  const board = buildBoard();
  assert.equal(board.entries.length, 6);
  assert.equal(board.review.length, 6);
  assert.equal(board.reviewed, 0);
  assert.ok(board.entries.every((entry) => entry.status === "unreviewed" && entry.action));
});

test("each board area is represented independently and ready claims require evidence", () => {
  const evidence = Object.fromEntries(areas.map(({ key }) => [key, { status: "evidence", note: "  Note  " }]));
  assert.equal(buildBoard(evidence).review.length, 0);
  assert.equal(buildBoard(evidence).entries[0].note, "Note");
  evidence.cost.note = "   ";
  const board = buildBoard(evidence);
  assert.equal(board.reviewed, 5);
  assert.deepEqual(board.missingEvidence.map(({ key }) => key), ["cost"]);
  assert.equal(board.review[0].status, "unreviewed");
});

test("board gaps and unknown values are not evidence; notes are bounded", () => {
  const board = buildBoard({
    dependencies: { status: "gap", note: "Not tested" },
    succession: { status: "fake", note: "<b>" },
    cost: { status: "evidence", note: "A".repeat(8000) }
  });
  assert.equal(board.entries[0].status, "gap");
  assert.equal(board.entries[1].status, "unreviewed");
  assert.equal(board.entries[2].note.length, 240);
  const brief = printableBoard(board);
  assert.match(brief, /not verified due diligence/i);
  assert.match(brief, /Critical-role backup: Gap identified\nNote: Not tested\nNext:/i);
  assert.match(brief, /Note: <b>/i);
  assert.doesNotMatch(brief, /100% ready|Readiness score/i);
});

test("valid benchmark compares absolute values and keeps reference context", () => {
  const result = compare(benchmark);
  assert.equal(result.difference, 3.5);
  assert.equal(result.company, 12.5);
  assert.equal(result.reference, 9);
  assert.equal(result.metric.unit, "%");
  assert.equal(result.scope, benchmark.scope);
  assert.equal(result.currency, null);
});

test("zero, equality and lower differences are legitimate", () => {
  assert.equal(compare({ ...benchmark, company: "0", reference: "100" }).difference, -100);
  assert.equal(compare({ ...benchmark, company: "0", reference: "0" }).difference, 0);
  assert.equal(compare({ ...benchmark, company: "1.005", reference: "1" }).difference, .01);
  assert.equal(compare({ ...benchmark, company: "1", reference: "1.005" }).difference, -.01);
  assert.equal(compare({ ...benchmark, company: ".000001", reference: 0 }).difference, 0);
});

test("bounds and ambiguous numeric input fail closed", () => {
  for (const invalid of ["", " ", "-0.1", "100.01", "1,5", "1,000", "1e2", "0xF", "Infinity", "1%", "1.1234567", NaN, null, true, {}]) {
    assert.match(compare({ ...benchmark, company: invalid }).error, /numbers/);
    assert.match(compare({ ...benchmark, reference: invalid }).error, /numbers/);
  }
});

test("unknown metric and missing provenance/comparability are rejected", () => {
  assert.match(compare({ ...benchmark, metric: "__proto__" }).error, /metric/);
  for (const key of ["source", "scope", "period", "limitations"]) {
    assert.match(compare({ ...benchmark, [key]: " " }).error, /source/);
  }
  assert.match(compare({ ...benchmark, comparable: false }).error, /Confirm/);
  assert.match(compare({ ...benchmark, comparable: "on" }).error, /Confirm/);
});

test("financial metrics require explicit supported single currency, without conversion", () => {
  for (const metric of ["revenue", "peopleCost"]) {
    const financial = { ...benchmark, metric, company: 10000, reference: 12500 };
    for (const currency of ["", "ZZZ", "USD/CAD", "USX", "usd", null]) {
      assert.match(compare({ ...financial, currency }).error, /currency/);
    }
    const result = compare({ ...financial, currency: "EUR" });
    assert.equal(result.currency, "EUR");
    if (Intl.supportedValuesOf?.("currency").includes("LKR")) assert.equal(compare({ ...financial, currency: "LKR" }).currency, "LKR");
    assert.equal(result.difference, -2500);
    assert.match(compare({ ...financial, currency: "EUR", company: 1e9 + 1 }).error, /numbers/);
  }
});
