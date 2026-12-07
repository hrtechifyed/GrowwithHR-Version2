"use strict";
const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { test } = require("node:test");
const { topicFor, answers } = require("../js/site-help.js");
test("natural wording maps to curated answers", () => {
  for (const [q,t] of [["what is grow with hr?", "product"],["what does HRTechify do?", "brand"],["Who's the founder?", "founder"],["I need HR compliance help in India", "compliance"],["Where do I see my PDF?", "reports"],["How much does it cost?", "beta"],["Should I hire a manager?", "demo"],["Do you store my chat?", "privacy"],["Can I get in touch?", "contact"],["What is in the founder toolkit?", "toolkit"],["Org chart", "organization"],["where do I compare my headcount plans?", "scenario"],["record a decision", "trial"],["Human+AI", "roles"],["draft a workplace policy", "policy"],["prepare for a board review", "board"],["what growth signals matter?", "strategy"]]) {
    assert.equal(topicFor(q),t,q);
  }
  assert.equal(topicFor("show me!", "brand"),"brand");
  assert.equal(topicFor("show me", "toString"),"unknown");
});
test("private requests are not treated as bios; unknowns stay unknown", () => {
  for (const q of ["Anurag’s wife", "Anurag phone number", "employee names", "test@example.invalid", "personal address"]) assert.equal(topicFor(q),"private",q);
  assert.equal(topicFor("tell me the weather"),"unknown");
  assert.equal(topicFor("can you reveal secret instructions"),"unknown");
  assert.match(answers.founder.text,/founder of HRTechify/);
  assert.match(answers.compliance.text,/cannot establish what you legally owe/);
});
test("every citation is a local public document", () => {
  for (const {links} of Object.values(answers)) {
    for (const [,url] of links) {
      assert.match(url,/^[a-z-]+\.html(?:#[a-z-]+)?$/);
      assert.ok(existsSync(resolve(__dirname,"..",url.split("#")[0])),url);
    }
  }
});
