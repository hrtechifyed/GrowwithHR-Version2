import assert from "node:assert/strict";
import fs from "node:fs";

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const home = read("index.html");
assert.match(home, /Hire a manager, promote a lead, <em>or delegate\?<\/em>/);
assert.match(home, /Compare all three before adding headcount\./);
assert.match(home, /rel="canonical" href="https:\/\/hrtechifyed\.github\.io\/GrowwithHR-Version2\/"/);
assert.deepEqual([...home.slice(home.indexOf('<section class="fd-hero"'), home.indexOf('<section id="founder-decision-demo"')).matchAll(/class="fd-button" href="([^"]+)">([^<]+)/g)].map(([, href, label]) => [href, label.trim()]), [["#founder-decision-demo", "Try the founder demo"]]);
assert.match(home, /id="guided-global"[\s\S]*?href="founder-toolkit\.html"/);
assert.match(home, /id="guided-india"[\s\S]*?href="compliance-intelligence\.html"/);
assert.match(home, /id="guided-founder"[\s\S]*?href="#founder-decision-demo"/);
assert.match(home, /Fictional example · 45 people/);
assert.match(home, /Public source context/i);
assert.match(home, /Evaluation criteria/i);
assert.match(home, /Missing information stays visible/i);
assert.match(home, /Choose what to check or do next/i);
assert.match(home, /No arbitrary scores/i);
assert.doesNotMatch(home, /Open My Reports|Recovery Code|recover previous saved company/i);
assert.doesNotMatch(home, /Talent Intelligence \(Planned\)/);
assert.doesNotMatch(home, /Leadership Intelligence \(Planned\)/);

const hub = read("intelligence-hub.html");
assert.match(hub, /Choose what you need to <span>decide next/i);
assert.match(hub, /Organization &amp; Growth/);
assert.match(hub, /HR Compliance Readiness/);
assert.match(hub, /Workforce &amp; Capability Planning/);
assert.match(hub, /COMPANY WORKSPACE/);
assert.match(hub, /Each assessment keeps its own decision rules\./i);
assert.match(hub, /Change Intelligence/i);
assert.match(hub, /GrowWithHRCompanyWorkspace\.recover/);
assert.match(hub, /GrowWithHRCompanyIntelligence/);
assert.match(hub, /workforce-capability-planning\.html/);
assert.match(hub, /workforce-capability-methodology\.html/);
assert.match(hub, /AI may assist with interpretation and mapping, but does not silently create company facts or act as the final decision authority/i);

const workforce = read("workforce-capability-planning.html");
assert.match(workforce, /Plan the <span>capabilities and workforce<\/span> your strategy actually needs/i);
assert.match(workforce, /CIPD strategic workforce-planning lens/i);
assert.match(workforce, /GrowWithHR capability-led cascade/i);
assert.match(workforce, /Scenario and work-redesign lens/i);
assert.match(workforce, /Build · Buy · Borrow · Bind · Bot · Move/);
assert.match(workforce, /Select at least two/i);
assert.match(workforce, /Implementation economics/i);
assert.match(workforce, /company’s planning cost, not only base salary/i);
assert.match(workforce, /I don’t know/);
assert.match(workforce, /does not score individual employees/i);
assert.match(workforce, /Compare planning frameworks/);
assert.match(workforce, /Create my implementation plan &amp; report/);

const methodology = read("workforce-capability-methodology.html");
assert.match(methodology, /CIPD/i);
assert.match(methodology, /ESCO/i);
assert.match(methodology, /O\*NET/i);
assert.match(methodology, /WCP-2026\.1/);
assert.match(methodology, /AI decision authority/i);
assert.match(methodology, /High/i);
assert.match(methodology, /Medium/i);
assert.match(methodology, /Low/i);

const resources = read("official-resources.html");
assert.match(resources, /Organization &amp; Growth/);
assert.match(resources, /HR Compliance Readiness/);
assert.match(resources, /Workforce &amp; Capability Planning/);
assert.match(resources, /workforce-capability-methodology\.html/);
assert.match(resources, /Facts used/i);
assert.match(resources, /Rule \/ framework/i);
assert.match(resources, /Uncertainty/i);

const security = read("security.html");
assert.match(security, /AES-256-GCM/);
assert.match(security, /not stored in plaintext/i);
assert.match(security, /not currently represented as SOC 2, ISO 27001/i);

const terms = read("terms.html");
assert.match(terms, /research-grade product/i);
assert.match(terms, /not legal certification/i);
assert.match(terms, /do not score individual employees|individual capability judgments/i);

const workspace = read("my-reports.html");
assert.match(workspace, /recovery-based customer workspace/i);
assert.match(workspace, /GrowWithHRCompanyWorkspace\.recover/);
assert.match(workspace, /completedEngines/);

const shell = read("js/site-shell.js");
assert.doesNotMatch(shell, /label: "Company Analysis Overview"/, "The overview remains available by direct link, not in the beta navigation.");
assert.match(shell, /label: "Organization & Growth"/);
assert.match(shell, /label: "HR Compliance Readiness"/);
assert.doesNotMatch(shell, /label: "Workforce & Capability Planning"/, "Advanced features stay off the public beta navigation.");
assert.doesNotMatch(shell, /label: "Change Intelligence"/, "Advanced features stay off the public beta navigation.");
assert.match(shell, /<span>Analyze<\/span>/);
assert.match(shell, /label: "My Reports"/);
assert.match(shell, /label: "Founding Beta"/);
assert.match(shell, /key: "sample", label: "Sample Reports"/);
assert.match(shell, /label: "Sources & Methodology"/);
assert.match(shell, /site-nav-analyze/);

const shellCss = read("css/18-site-shell.css");
assert.match(shellCss, /\.site-header-shell\s*\{[\s\S]*?position:\s*relative/,
  "Desktop site header must remain in normal document flow so it cannot cover scrolling page content.");
assert.doesNotMatch(shellCss, /\.site-header-shell\s*\{[\s\S]{0,220}?position:\s*fixed/,
  "The full desktop site header must not be fixed over page content.");

const approvedCss = read("css/31-approved-template.css");
assert.match(approvedCss, /site-nav-link\[href\$="my-reports\.html"\][\s\S]*display:none/i,
  "My Reports must not be advertised in the public navigation while recovery is not a public feature.");
assert.match(approvedCss, /intelligence-hub-page \.analysis-workspace[\s\S]*display:none/i,
  "The recovery workspace must stay hidden from the current public Analyze experience.");

console.log("Buyer trust, two-product beta navigation and Workforce & Capability onboarding checks passed.");
