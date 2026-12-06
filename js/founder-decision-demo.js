(() => {
    "use strict";

    const root = document.querySelector("[data-founder-demo]");
    if (!root) return;
    const select = selector => root.querySelector(selector);
    const form = select("form");
    const fields = Object.fromEntries(["bottleneck", "lead", "manager", "promote", "budget"].map(name => [name, form.elements.namedItem(name)]));
    const costDetails = select(".fd-costs");
    const status = select(".fd-status");
    const error = select(".fd-input-error");
    const actions = select(".fd-brief-actions");
    const copy = select("[data-copy-brief]");
    const download = select("[data-download-brief]");
    const fallback = select("[data-brief-fallback]");
    const fallbackText = select("#fd-brief-text");
    const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
    const readout = {
        recommendation: select("[data-recommendation]"),
        reason: select("[data-reason]"),
        action: select("[data-action]"),
        revisit: select("[data-revisit]")
    };
    const options = [
        { key: "hire", label: "Hire a manager", field: "manager" },
        { key: "promote", label: "Promote a lead", field: "promote" },
        { key: "delegate", label: "Delegate approvals", field: null }
    ];
    let brief = "";

    function recommendation({ bottleneck, lead, manager, promote, budget }) {
        if (bottleneck === "approvals" && lead === "ready") return {
            key: "delegate",
            recommendation: "Delegate approvals first",
            reason: "A ready lead can take routine approvals. Start there before adding another layer.",
            action: "Founder and delivery lead: agree what the lead can approve, then try it for two weeks. Track approval turnaround and escalations.",
            revisit: "Approval times don’t improve or the lead can’t make space for the work."
        };
        if (bottleneck === "approvals" && lead === "stretch") return {
            key: "delegate",
            recommendation: "Free up capacity, then delegate",
            reason: "The bottleneck is who can decide. Giving the lead more decisions without removing work may just move the queue.",
            action: "Founder: move one responsibility off the lead’s plate this week. Run a two-week trial with a written approval limit and track escalations.",
            revisit: "You can’t free up the lead’s time, or routine approvals still wait after the trial."
        };
        if (bottleneck === "ownership" && lead === "ready") return {
            key: "delegate",
            recommendation: "Test clear ownership before changing titles",
            reason: "A ready lead can take end-to-end ownership for one workstream before you commit to a new reporting layer.",
            action: "Founder and lead: write down who decides scope, timing and escalations this week. Test it on one workstream for two weeks.",
            revisit: "Delivery handoffs remain slow or the owner needs more formal authority than the trial allows."
        };
        if ((bottleneck === "coaching" || bottleneck === "ownership") && lead !== "none" && promote <= budget) return {
            key: "promote",
            recommendation: "Pilot a broader remit for the lead",
            reason: `A lead is available and the assumed ${money.format(promote)} monthly increase fits the budget. Treat protected time and management support as prerequisites.`,
            action: "Founder and lead: agree a written remit, remove conflicting delivery duties, and trial it for 30 days. Track coaching time and unresolved escalations.",
            revisit: "You can’t free up time, the lead doesn’t want the role, or the team still needs dedicated management capacity."
        };
        if ((bottleneck === "coaching" || bottleneck === "ownership") && manager <= budget) return {
            key: "hire",
            recommendation: "Scope a dedicated manager",
            reason: `The need appears to require ongoing ownership or coaching, the lead option isn’t ready or within budget, and the assumed ${money.format(manager)} monthly cost fits.`,
            action: "Founder and finance owner: within one week, define the outcomes the manager would own, check recruiting and ramp-up costs, and agree who covers the gap until the role is filled.",
            revisit: "The scope resolves into approval rules, an internal lead becomes viable, or the fully loaded cost no longer fits."
        };
        if (bottleneck === "unknown") return {
            key: null,
            recommendation: "Diagnose the bottleneck before adding headcount",
            reason: "The cost comparison alone can’t tell you whether the problem is decision authority, delivery ownership or coaching capacity.",
            action: "Founder or COO: log stuck decisions for one week. For each, note who could decide it, why it waited and which work was delayed.",
            revisit: "Once you know which decisions repeatedly get stuck and whether someone has the authority and time to own them."
        };
        return {
            key: null,
            recommendation: "Pause before committing to a role",
            reason: bottleneck === "approvals"
                ? "There’s no confirmed owner for routine approvals. More headcount won’t establish decision authority by itself."
                : "There isn’t a confirmed lead option that fits, and the estimated cost of hiring is above the stated payroll budget.",
            action: "Founder and COO: this week, name an interim owner for one workstream, check their available time, and revisit the cost and role assumptions with finance.",
            revisit: "An owner is confirmed with enough time, the payroll budget changes, or persistent coaching and delivery gaps justify a dedicated role."
        };
    }

    function validateMoney() {
        for (const name of ["manager", "promote", "budget"]) {
            const field = fields[name];
            if (field.validity.valid && Number.isSafeInteger(field.valueAsNumber)) {
                field.removeAttribute("aria-invalid");
                continue;
            }
            costDetails.open = true;
            field.setAttribute("aria-invalid", "true");
            field.focus();
            error.hidden = false;
            error.textContent = `Enter a whole rupee amount from ${money.format(Number(field.min))} to ${money.format(Number(field.max))} for ${field.labels[0].textContent.replace(" (₹)", "").toLowerCase()}.`;
            return false;
        }
        error.hidden = true;
        error.textContent = "";
        return true;
    }

    function update(announce) {
        if (!validateMoney()) return;
        const values = {
            bottleneck: fields.bottleneck.value,
            lead: fields.lead.value,
            manager: fields.manager.valueAsNumber,
            promote: fields.promote.valueAsNumber,
            budget: fields.budget.valueAsNumber
        };
        const decision = recommendation(values);
        const costLines = [];
        for (const option of options) {
            const amount = option.field ? values[option.field] : 0;
            const within = amount <= values.budget;
            const card = select(`[data-option="${option.key}"]`);
            const flag = card.querySelector("[data-budget]");
            card.dataset.recommended = (option.key === decision.key).toString();
            card.querySelector("[data-cost]").textContent = `${money.format(amount)}/mo`;
            flag.dataset.over = (!within).toString();
            flag.textContent = within ? "Within budget" : "Over budget";
            costLines.push(`${option.label}: ${money.format(amount)}/month extra payroll (${flag.textContent.toLowerCase()})`);
        }
        for (const key of Object.keys(readout)) readout[key].textContent = decision[key];
        brief = [
            "GROWWITHHR | FOUNDER DECISION BRIEF", "Should I hire a manager yet?", "",
            "Fictional example starting point: 45 people, Bengaluru, B2B software.",
            `Bottleneck: ${fields.bottleneck.selectedOptions[0].textContent}.`,
            `Existing lead: ${fields.lead.selectedOptions[0].textContent}.`,
            `Extra monthly payroll budget: ${money.format(values.budget)}.`, "",
            "OPTIONS", ...costLines, "Delegation assumes no extra payroll, not zero time or operating cost.", "",
            "RECOMMENDATION", decision.recommendation, decision.reason, "",
            "ACTION", decision.action, "",
            "REVISIT IF", decision.revisit, "",
            "Based on the inputs shown. These illustrative costs exclude any costs not supplied. Not a benchmark or an employment decision."
        ].join("\n");
        fallback.hidden = true;
        fallbackText.value = "";
        copy.disabled = false;
        download.disabled = false;
        actions.hidden = false;
        status.textContent = announce ? `Comparison updated. ${decision.recommendation}.` : "";
    }

    form.addEventListener("submit", event => { event.preventDefault(); update(true); });
    form.addEventListener("input", () => {
        brief = "";
        copy.disabled = true;
        download.disabled = true;
        fallback.hidden = true;
        fallbackText.value = "";
        status.textContent = "Assumptions changed. Compare options to refresh your decision brief.";
    });
    form.addEventListener("reset", () => {
        window.setTimeout(() => {
            costDetails.open = false;
            for (const field of Object.values(fields)) field.removeAttribute("aria-invalid");
            update(false);
            status.textContent = "Fictional example restored.";
        }, 0);
    });
    copy.addEventListener("click", async () => {
        if (!brief) return;
        try {
            if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
            await navigator.clipboard.writeText(brief);
            status.textContent = "Decision brief copied.";
        } catch {
            fallbackText.value = brief;
            fallback.hidden = false;
            fallbackText.focus();
            fallbackText.select();
            status.textContent = "Automatic copy isn’t available. Copy the selected text.";
        }
    });
    download.addEventListener("click", () => {
        if (!brief) return;
        const url = URL.createObjectURL(new Blob([brief], { type: "text/plain;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "growwithhr-founder-decision-brief.txt";
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        status.textContent = "Decision brief download requested.";
    });
    update(false);
})();
