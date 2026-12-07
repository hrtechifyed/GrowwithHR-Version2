const assert = require("node:assert/strict");
const test = require("node:test");
const { workPlan, rolePlan, MAX_ROWS } = require("../js/global-work-design.js");

const task = (mode, sensitivity = "routine", overrides = {}) => ({
  name: "Route requests", mode, sensitivity, hours: "2.5", owner: "Ops Lead", criterion: "Measure routing accuracy", ...overrides
});

test("candidate groups sum only user-entered current hours", () => {
  const result = workPlan([task("human"), task("assist"), task("automate"), task("assist", "restricted")]);
  assert.deepEqual(result.totals, { human: 2.5, assist: 2.5, automate: 2.5, review: 2.5 });
  assert.match(result.lines[2].action, /sandbox.*manual fallback/);
  assert.match(result.lines[1].action, /human role/);
});
test("restricted and unknown contexts fail closed for every AI mode", () => {
  for (const mode of ["assist", "automate"]) for (const sensitivity of ["unknown", "restricted", "not valid", undefined]) {
    if (sensitivity === undefined) continue;
    const result = workPlan([task(mode, sensitivity)]);
    assert.equal(result.lines[0].status, "review");
    assert.equal(result.totals[mode], 0);
  }
  assert.equal(workPlan([{name:"A",mode:"assist",owner:"Ops",criterion:"Pass"}]).lines[0].status, "review");
  assert.equal(workPlan([task("human", "restricted")]).lines[0].status, "human");
});
test("AI use needs both owner and success criterion; unknown mode defaults to human", () => {
  for (const overrides of [{ owner: " " }, { criterion: " " }]) {
    assert.equal(workPlan([task("assist", "routine", overrides)]).lines[0].status, "review");
  }
  assert.equal(workPlan([task("unsupported")]).lines[0].status, "human");
});
test("missing and unsafe hours do not become zero estimates", () => {
  for (const hours of ["", "  ", "Infinity", "-1", "10001", "1e3", "50.123", null]) {
    const line = workPlan([task("human", "routine", { hours })]).lines[0];
    assert.equal(line.hours, null);
    assert.match(line.notes[0], /not included/);
  }
  assert.equal(workPlan([task("human", "routine", { hours: "0" })]).lines[0].hours, 0);
  assert.equal(workPlan([task("human", "routine", { hours: "10000" })]).totals.human, 10000);
});
test("both planning functions honor data-size boundary", () => {
  const rows = Array.from({ length: MAX_ROWS + 1 }, (_, n) => task("human", "routine", { name: "Task " + n }));
  assert.equal(workPlan(rows).lines.length, MAX_ROWS);
  assert.equal(rolePlan(rows).lines.length, MAX_ROWS);
});
test("same role may do the work and own the decision, with clean roles only", () => {
  const { lines, charters } = rolePlan([{ name: "Scope", r: "Delivery Lead, delivery lead", a: " Delivery Lead ", c: "Finance", i: "Sponsor" }]);
  assert.equal(lines[0].issues.length, 0);
  assert.deepEqual(lines[0].assignments.r, ["Delivery Lead"]);
  assert.deepEqual(charters[0], { role:"Delivery Lead",r:["Scope"],a:["Scope"],c:[],i:[] });
  assert.equal(charters.length, 3);
});
test("Unicode/case-equivalent roles create one charter across decisions", () => {
  const { charters } = rolePlan([{name:"Scope",r:"Équipe",a:"Équipe"}, {name:"Budget",r:"e\u0301quipe",a:"équipe"}]);
  assert.equal(charters.length, 1);
  assert.deepEqual(charters[0].a, ["Scope","Budget"]);
});
test("unowned, ambiguous and incomplete decisions do not generate charters", () => {
  const result = rolePlan([{name:"One",r:"Ops"}, {name:"Two",a:"Ops, Finance",r:"Team"}, {name:"Three",a:"Lead"}]);
  assert.match(result.lines[0].issues[0], /Missing decision owner/);
  assert.match(result.lines[1].issues[0], /Overlapping decision rights/);
  assert.match(result.lines[2].issues[0], /Missing delivery/);
  assert.deepEqual(result.charters, []);
});
test("conflicting consultation roles and duplicate decision names stay out of charters", () => {
  const result = rolePlan([
    {name:"Approve  scope",r:"Ops",a:"Ops"}, {name:"approve scope",r:"Ops",a:"Finance"},
    {name:"Buy",r:"Ops",a:"Ops",c:"OPS",i:"Ops"}, {name:"Budget",r:"Ops",a:"Ops"}
  ]);
  assert.match(result.lines[0].issues[0], /Duplicate decision/);
  assert.match(result.lines[1].issues[0], /Duplicate decision/);
  assert.match(result.lines[2].issues[0], /overlapping consultation/);
  assert.deepEqual(result.charters[0].a, ["Budget"]);
});
