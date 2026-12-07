const { test } = require("node:test");
const assert = require("node:assert/strict");
const { assess, normalizeCount, validateBaseline } = require("../js/global-strategy.js");

test("unknown inputs do not imply zero, no, or a recommendation", () => {
    assert.deepEqual(assess({}), assess(undefined));
    const report = assess({ previousHeadcount: " ", currentLayers: false, funding: "perhaps" });
    assert.equal(report.unknown.length, 8);
    assert.equal(report.facts.previousHeadcount, null);
    assert.equal(report.facts.funding, null);
    assert.equal(report.facts.currentLayers, null);
    assert.deepEqual(report.recommendations, []);
});

test("count normalization handles boundaries and rejects malformed, fractional and out-of-range input", () => {
    for (const [raw, expected] of [[0,0], [" 08 ",8], [1000,1000], [1001,null], [-1,null],
        ["1.2",null], ["-1",null], [1.2,null], ["1,000",null], ["1e3",null], ["<img>",null],
        [Infinity,null], [NaN,null], [true,null], [null,null], [[],null], [{},null]]) {
        assert.equal(normalizeCount(raw, 1000), expected, String(raw));
    }
});

test("zero is a fact and gives direction only against a valid known comparator", () => {
    assert.deepEqual(assess({ currentHeadcount: 0 }).recommendations, []);
    const growth = assess({ previousHeadcount: 0, currentHeadcount: 1 }).recommendations[0];
    assert.match(growth.why, /0 to 1/);
    assert.match(growth.action, /coaching/);
    const shrink = assess({ previousHeadcount: 1, currentHeadcount: 0 }).recommendations[0];
    assert.match(shrink.action, /each still has an owner/);
});

test("unchanged complete facts produce no recommendation and no unknowns", () => {
    const report = assess({ previousHeadcount: 0, currentHeadcount: 0, previousLayers: 0, currentLayers: 0,
        costs: "no", bottleneck: "no", rollout: "no", funding: "no" });
    assert.deepEqual(report.unknown, []);
    assert.deepEqual(report.recommendations, []);
});

test("signals follow an explicit order with reason, test, measure and a review gate", () => {
    const report = assess({ previousHeadcount: 28, currentHeadcount: 45, previousLayers: 2, currentLayers: 3,
        costs: "yes", bottleneck: "yes", rollout: "yes", funding: "yes", country: "not-india" });
    assert.deepEqual(report.recommendations.map(r => r.id), ["costs", "bottleneck", "headcount", "layers", "rollout", "funding"]);
    for (const finding of report.recommendations) {
        for (const key of ["title", "why", "action", "measure", "revisit"]) assert.ok(finding[key].length > 20);
        assert.doesNotMatch(JSON.stringify(finding), /compliance|statutory|India|\bAI\b/);
    }
});

test("signal combinations never fabricate an event when the value is no or unknown", () => {
    const keys = ["costs", "bottleneck", "rollout", "funding"];
    const values = ["yes", "no", ""];
    for (const a of values) for (const b of values) for (const c of values) for (const d of values) {
        const inputs = [a,b,c,d];
        const report = assess(Object.fromEntries(keys.map((key, i) => [key, inputs[i]])));
        assert.deepEqual(report.recommendations.map(cue => cue.id), keys.filter((_, i) => inputs[i] === "yes"));
    }
});

test("saved baseline accepts only canonical counts and preserves zero and unknown distinctly", () => {
    for (const raw of [null, false, [], {}, { headcount: "40" }, { layers: 1.1 }, { headcount: -2 }]) {
        assert.equal(validateBaseline(raw), null);
    }
    assert.deepEqual(validateBaseline({ headcount: 0, layers: null }), { headcount: 0, layers: null });
    assert.deepEqual(validateBaseline({ headcount: 1000000, layers: 1000, ignored: "data" }), { headcount: 1000000, layers: 1000 });
});
