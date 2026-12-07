"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../js/decision-review-core.js");
const task = (id, additions = {}) => ({ id, title: id.toUpperCase(), ...additions });
const draft = (additions = {}) => ({ id: "d1", title: "Delegate?", tasks: [], ...additions });

test("normalizes only known properties and preserves multilingual plain text", () => {
    const result = core.validate(draft({ title: "  स्थानांतरण? ", notes: "\x1bABC \u202e اختبار\r\n note" + "a".repeat(1300), extra: "ignore" }));
    assert.equal(result.draft.title, "स्थानांतरण?");
    assert.match(result.draft.notes, /^ABC  اختبار\n note/);
    assert.equal(result.draft.notes.length, 1200);
    assert.equal(result.draft.extra, undefined);
    assert.equal(core.validate(draft({ title: "a".repeat(159) + "🚀" })).draft.title.length, 159);
});

test("validates the calendar and requires observed results before choosing a review outcome", () => {
    for (const date of ["2027-02-29", "2027-04-31", "2400-01-00", "2027-2-10", "0000-01-01", "1899-12-31"]) assert.equal(core.validDate(date), false);
    for (const date of ["2028-02-29", "1900-01-01", "2400-02-29", "9999-12-31"]) assert.equal(core.validDate(date), true);
    assert.equal(core.validate(draft({ title: "\n" })).field, "review-title");
    assert.equal(core.validate(draft({ reviewDate: "2027-02-29" })).field, "review-date");
    assert.equal(core.validate(draft({ next: "continue" })).field, "review-outcome");
    assert.equal(core.validate(draft({ next: "continue", outcome: "Median reduced from 8 to 4 hours." })).draft.next, "continue");
    assert.equal(core.validate(draft({ next: ["continue"] })).draft.next, "");
});

test("rejects invalid, cyclic and incomplete transitive task prerequisites", () => {
    const cases = [
        [[task("a", { dependency: "missing" })], /existing prerequisite/],
        [[task("a", { dependency: "a" })], /loop/],
        [[task("a", { dependency: "b" }), task("b", { dependency: "c" }), task("c", { dependency: "a" })], /loop/],
        [[task("a"), task("b", { dependency: "a", done: true }), task("c", { dependency: "b", done: true })], /Complete the prerequisites/],
        [[task("a"), task("a")], /read one/],
        [[task("a", { title: " " })], /name for each/],
        [[task("a", { date: "2026-30-30" })], /due date/],
        [Array.from({ length: 13 }, (_, i) => task("a" + i)), /up to 12/]
    ];
    for (const [tasks, regex] of cases) assert.match(core.validate(draft({ tasks })).error, regex);
    assert.ok(core.validate(draft({ tasks: [task("a", { done: true }), task("b", { dependency: "a", done: true }), task("c", { dependency: "b", done: true })] })).draft);
    assert.equal(core.validate(draft({ tasks: [task("a", { done: "true" })] })).draft.tasks[0].done, false);
});

test("round-trips supported records and fails safely on corrupted, duplicate, oversized or unsupported collections", () => {
    const expected = core.validate(draft({ notes: "Private planning data" })).draft;
    assert.deepEqual(core.decode(core.encode([expected])), { drafts: [expected] });
    assert.deepEqual(core.decode(null), { drafts: [] });
    for (const payload of ["{", "null", '{"version":2,"drafts":[]}', JSON.stringify({ version: 1, drafts: [draft(), draft()] }), JSON.stringify({ version: 1, drafts: [draft({ id: "<id>" })] })]) {
        assert.deepEqual(core.decode(payload), { drafts: [], invalid: true });
    }
    assert.throws(() => core.encode([expected, expected]), /Invalid draft/);
    assert.throws(() => core.encode(new Array(21).fill(expected)), /Invalid collection/);
});

test("brief uses human-readable labels and no storage identifiers", () => {
    const result = core.validate(draft({ id: "keep-record-id-out", outcome: "4 hours", next: "adjust",
        tasks: [task("private-task-id", { done: true, owner: "Founder", date: "2026-12-11" }),
            task("b", { dependency: "private-task-id" })] })).draft;
    const brief = core.formatBrief(result);
    assert.match(brief, /1\. \[Done\].*Owner: Founder.*Due: 2026-12-11/i);
    assert.match(brief, /2\. \[Open\] B \| After action 1/);
    assert.match(brief, /Decision after the trial: Adjust the trial/);
    assert.doesNotMatch(brief, /keep-record-id-out|private-task-id:|data:/i);
});
