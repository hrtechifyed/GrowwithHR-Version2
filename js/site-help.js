/* Curated, local site guide. No remote calls, account access, or stored chat. */
(function (root) {
  "use strict";
  const answers = Object.freeze({
    product: {text:"GrowWithHR is an HRTechify product for founders and people leaders. It helps you examine how your company is organised and review HR compliance readiness for India operations. It shows the facts and reasoning behind its findings.", links:[["About GrowWithHR","more-info.html#about"],["View sample reports","sample-reports.html"]], next:["demo","compliance"]},
    demo: {text:"Try the free Founder Demo with a fictional 45-person company. It compares hiring a manager, promoting a team lead, and delegating decisions without hiring. Change the assumptions and take away a short decision brief. The demo is illustrative, not a forecast or hiring recommendation for your company.", links:[["Try the Founder Demo","index.html#founder-decision-demo"]],next:["organization","reports"]},
    organization: {text:"Organization & Growth looks at company-level patterns such as management capacity, reporting layers, ownership and founder dependence. It does not score individual employees.",links:[["Start Organization & Growth","organization-intelligence.html"],["See sample reports","sample-reports.html"]],next:["demo","compliance"]},
    compliance: {text:"HR Compliance Readiness is for India operations. It shows areas to review, missing facts and supporting sources. It cannot establish what you legally owe, certify compliance, or replace qualified legal advice.",links:[["Open HR Compliance Readiness","compliance-intelligence.html"],["See evidence and sources","official-resources.html"]],next:["reports","privacy"]},
    reports: {text:"The public Sample Reports page lets you see what the output looks like. To return to a previous report, use My Reports and follow its sign-in instructions. This guide cannot open private reports or view your account.",links:[["See sample reports","sample-reports.html"],["Go to My Reports","my-reports.html"]],next:["organization","privacy"]},
    toolkit: {text:"The public Founder & Leader Toolkit links to global planning tools and a separate section for India operations. You can compare scenarios, review a decision, clarify roles, draft policies, and prepare board evidence.",links:[["Explore the toolkit","founder-toolkit.html"],["Try the Founder Demo","index.html#founder-decision-demo"]],next:["scenario","trial","strategy"]},
    scenario: {text:"Decision Scenario Studio compares headcount, management capacity and workforce costs under different plans. Its projections use the assumptions you enter, not market benchmarks or forecasts.",links:[["Open Decision Scenario Studio","decision-scenario-studio.html"]],next:["trial","strategy"]},
    trial: {text:"Save Decision & Review helps you record options, give a trial an owner and check what actually happened. Start with a decision you can revisit and a measure you can observe.",links:[["Open Save Decision & Review","decision-review.html"]],next:["scenario","board"]},
    strategy: {text:"Strategy Partner helps you use changes in your company to identify what needs attention next. It is a planning tool, not a prediction or legal determination.",links:[["Open Strategy Partner","global-strategy.html"]],next:["scenario","organization"]},
    roles: {text:"Work Design & Role Clarity helps you map which tasks people lead, where AI can assist, and who owns or approves the work. It does not score individual employees.",links:[["Open Work Design & Role Clarity","global-work-design.html"]],next:["trial","organization"]},
    policy: {text:"Policy Review & Builder helps you draft an internal policy outline and record gaps. Select the India evidence checklist only for India operations; legal evaluation is separate.",links:[["Open Policy Review & Builder","policy-review.html"],["Explore the toolkit","founder-toolkit.html"]],next:["compliance","privacy"]},
    board: {text:"Board Readiness & Benchmarks helps you prepare evidence for leadership review and compare your company with a documented reference. It does not certify your company or guarantee a benchmark is applicable.",links:[["Open Board Readiness & Benchmarks","global-board-readiness.html"]],next:["strategy","reports"]},
    brand: {text:"HRTechify makes GrowWithHR. Its public focus is People • Technology • Growth: combining HR expertise, workplace insight and technology to explore better ways of managing people, organisations and work.",links:[["About HRTechify","more-info.html#about"],["Public contact information","more-info.html#contact"]],next:["founder","product"]},
    founder: {text:"Anurag Sinha is the founder of HRTechify, the company behind GrowWithHR. That is what the public About page confirms. This guide does not provide personal, private, or unverified biographical details.",links:[["Read the About page","more-info.html#about"]],next:["brand","product"]},
    privacy: {text:"This guide does not save or send your questions. Please do not enter employee information, passwords or sensitive company details. Other parts of GrowWithHR, such as assessments and report delivery, have their own data policies.",links:[["Read the privacy information","more-info.html#privacy"],["Security and data","security.html"]],next:["reports","contact"]},
    contact: {text:"Use the website’s public Contact section to ask HRTechify a product question. This guide does not send messages, open support tickets or collect contact details.",links:[["Public contact information","more-info.html#contact"]],next:["product","brand"]},
    beta: {text:"The public Founding Beta page describes how to try the assessments and how to ask about a Founder Decision Review. Use it for current programme details; this guide does not quote prices or confirm availability.",links:[["View Founding Beta","founding-beta.html"]],next:["demo","contact"]},
    private: {text:"I can only discuss public site information. Please don’t enter personal information, credentials or employee details here.",links:[["Read privacy information","more-info.html#privacy"]],next:["product","brand"]},
    unknown: {text:"I don’t have a verified answer to that. I can explain GrowWithHR, the Founder Demo, HRTechify, or the public founder information.",links:[["About GrowWithHR","more-info.html#about"]],next:["product","demo","brand"]}
  });
  const questions = Object.freeze({product:"What is GrowWithHR?",demo:"How does the Founder Demo work?",organization:"What does Organization & Growth do?",compliance:"Can I check India compliance readiness?",reports:"Where can I see my reports?",toolkit:"Where is the Founder Toolkit?",scenario:"How can I compare headcount plans?",trial:"Where can I record a decision?",strategy:"How do I review growth signals?",roles:"How do I clarify roles?",policy:"Can I draft a policy outline?",board:"How do I prepare a board review?",brand:"What is HRTechify?",founder:"Who is Anurag Sinha?",privacy:"Do you save my questions?",contact:"How can I contact HRTechify?",beta:"What is the Founding Beta?"});
  function topicFor(input, last) {
    const q = String(input || "").normalize("NFKC").toLowerCase().trim().slice(0, 200).replace(/[’']/g, "");
    if (!q) return "unknown";
    if (/\b(home address|private|personal (?:email|phone|address|life)|mobile number|phone number|password|salary|family|wife|children|age|net worth|birth(?:day| date)|employee names|credentials|access token)\b/.test(q) || /\S+@\S+\.\S+/.test(q)) return "private";
    if (/\b(privacy|security|data retention|collect data|save (?:my |the )?(?:chat|questions)|track me|store (?:my |the )?(?:data|chat|questions))\b/.test(q)) return "privacy";
    if (/\b(contact|reach out|support email|speak to|talk to|write to|get in touch)\b/.test(q)) return "contact";
    if (/\b(anurag(?: sinha)?|who (?:built|created|owns|started)|who(?: is|s) the founder|who is behind|founder of hrtechify)\b/.test(q)) return "founder";
    if (/\b(founder decision review|founding beta|paid pilot|pricing|price|how much does it cost)\b/.test(q)) return "beta";
    if (/\b(policy (?:review|builder|outline|draft)|draft (?:an? )?(?:[a-z]+ )?(?:policy|policies)|india (?:evidence|policy) checklist)\b/.test(q)) return "policy";
    if (/\b(board|benchmark|leadership review)\b/.test(q)) return "board";
    if (/\b(role clarity|work design|human\s*\+\s*ai|ai assists?|clarify (?:the )?roles?)\b/.test(q)) return "roles";
    if (/\b(decision trial|decision review|decision outcomes?|(?:save|record|revisit) (?:a |the |my )?decision|trial owner)\b/.test(q)) return "trial";
    if (/\b(growth signals?|strategy partner|business changes?)\b/.test(q)) return "strategy";
    if (/\b(scenario|runway|headcount plans?|compare (?:headcount|workforce costs?|scenarios?))\b/.test(q)) return "scenario";
    if (/\b(compliance|legal|labou?r law|epf|esi|posh|statutory)\b/.test(q) || /\b(?:india|indian) (?:regulations|rules)\b/.test(q)) return "compliance";
    if (/\b(report|reports|pdf|download|deliver|sign in|login)\b/.test(q)) return "reports";
    if (/\b(toolkit|templates|resources for founders)\b/.test(q)) return "toolkit";
    if (/\b(demo|next hire|hiring a manager|hire a manager|promote a lead|delegate approvals|headcount decision)\b/.test(q)) return "demo";
    if (/\b(org(?:aniz|anis)ation|org chart|structure|growth assessment|ownership|reporting layers)\b/.test(q)) return "organization";
    if (/\b(hr\s*techify|people technology growth)\b/.test(q)) return "brand";
    if (/\b(grow\s*with\s*hr|growwithhr|product|what can (?:it|you|i) do)\b/.test(q)) return "product";
    if (/^(?:show me|where (?:is it|can i find it|do i start)|tell me more|how do i start|how (?:does|do) (?:it|i) work|what next)[?.! ]*$/.test(q) && Object.hasOwn(answers, last)) return last;
    return "unknown";
  }
  function mount({rootPrefix = ""} = {}) {
    const d = root.document;
    if (!d?.body || d.getElementById("gwh-site-help")) return;
    const wrapper = d.createElement("div");
    wrapper.id = "gwh-site-help";
    wrapper.innerHTML = '<button class="gwh-help-trigger" type="button" aria-expanded="false" aria-controls="gwh-help-panel" aria-label="Site help"><span aria-hidden="true">?</span><span>Site help</span></button><section class="gwh-help-panel" id="gwh-help-panel" role="region" aria-labelledby="gwh-help-title" hidden><header><div><strong id="gwh-help-title">GrowWithHR site guide</strong><small>Answers from our public pages</small></div><button class="gwh-help-close" type="button" aria-label="Close site guide">×</button></header><div class="gwh-help-content"><div class="gwh-help-reply" role="status" aria-live="polite" aria-atomic="true"></div><div class="gwh-help-sources" aria-label="Related pages"></div><div class="gwh-help-topics" aria-label="Suggested questions"></div><form class="gwh-help-form"><label for="gwh-help-question">Ask a question</label><div><input id="gwh-help-question" type="search" maxlength="200" required autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="e.g. What is HRTechify?"><button type="submit">Ask</button></div><small>Don’t enter personal or company-sensitive details.</small></form></div></section>';
    d.body.append(wrapper);
    const get = (q) => wrapper.querySelector(q);
    const trigger = get(".gwh-help-trigger");
    const close = get(".gwh-help-close");
    const panel = get(".gwh-help-panel");
    const sources = get(".gwh-help-sources");
    const reply = get(".gwh-help-reply");
    const topics = get(".gwh-help-topics");
    const form = get(".gwh-help-form");
    const input = get("#gwh-help-question");
    let last = "";
    function prompt(ids) {
      topics.replaceChildren(...ids.map((id) => {
        const b = d.createElement("button");
        b.type = "button";
        b.textContent = questions[id];
        b.addEventListener("click", () => { if (submitTopic(id)) triggerFeedbackFocus(); });
        return b;
      }));
    }
    function triggerFeedbackFocus() { input.focus({preventScroll:true}); }
    function submitTopic(id) {
      if (!answers[id]) return false;
      const a = answers[id];
      last = id === "private" || id === "unknown" ? "" : id;
      reply.textContent = a.text;
      sources.replaceChildren(...a.links.map(([text, path]) => {
        const link = d.createElement("a");
        link.href = rootPrefix + path;
        link.textContent = text;
        return link;
      }));
      prompt(a.next);
      get(".gwh-help-content").scrollTop = 0;
      return true;
    }
    function toggle(open, focus = true) {
      panel.hidden = !open;
      trigger.setAttribute("aria-expanded", String(open));
      if (!focus) return;
      (open ? close : trigger).focus({preventScroll:true});
    }
    prompt(["product","demo","brand","founder"]);
    reply.textContent = "Ask about GrowWithHR, HRTechify, or its founder. I’ll point you to the pages that support the answer.";
    trigger.addEventListener("click", () => toggle(panel.hidden));
    close.addEventListener("click", () => toggle(false));
    wrapper.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !panel.hidden) { event.preventDefault(); event.stopPropagation(); toggle(false); }
    });
    d.addEventListener("pointerdown", (event) => { if (!panel.hidden && !wrapper.contains(event.target)) toggle(false, false); });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!input.value.trim()) return;
      const id = topicFor(input.value, last);
      input.value = "";
      submitTopic(id);
    });
  }
  const api = Object.freeze({mount, topicFor, answers});
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.GrowWithHRSiteHelp = api;
})(typeof window === "object" ? window : globalThis);
