(function (root, make) {
    "use strict";
    const api = make();
    if (typeof module === "object" && module.exports) module.exports = api;
    else if (root.document) api.bind(root);
})(typeof globalThis === "object" ? globalThis : this, function () {
    "use strict";

    // Compare exact company counts; don’t use a universal growth or staffing threshold.
    const STORAGE_KEY = "growwithhr.global-strategy.baseline.v1";
    const countFields = Object.freeze({
        previousHeadcount: 1000000, currentHeadcount: 1000000,
        previousLayers: 1000, currentLayers: 1000
    });
    const signals = Object.freeze({
        costs: "Whether people costs are above plan",
        bottleneck: "Whether approvals wait on the founder or senior lead",
        funding: "Whether new funding has been confirmed",
        rollout: "Whether a new market or service launch is planned"
    });

    function normalizeCount(raw, max) {
        if (typeof raw === "string" && !/^\d+$/.test(raw.trim())) return null;
        if (typeof raw !== "string" && typeof raw !== "number") return null;
        const value = Number(raw);
        return Number.isSafeInteger(value) && value >= 0 && value <= max ? value : null;
    }

    function assess(input) {
        const facts = {};
        const unknown = [];
        const recommendations = [];
        function add(id, title, why, action, measure, revisit) {
            recommendations.push({ id, title, why, action, measure, revisit });
        }
        for (const [key, limit] of Object.entries(countFields)) {
            facts[key] = normalizeCount(input?.[key], limit);
        }
        for (const [key, label] of Object.entries(signals)) {
            facts[key] = ["yes", "no"].includes(input?.[key]) ? input[key] : null;
            if (facts[key] === null) unknown.push(label);
        }
        for (const item of [
            ["previousHeadcount", "Previous headcount"], ["currentHeadcount", "Current headcount"],
            ["previousLayers", "Previous reporting layers"], ["currentLayers", "Current reporting layers"]
        ]) if (facts[item[0]] === null) unknown.push(item[1]);

        // Explicit cost and decision bottlenecks are placed ahead of structural changes.
        if (facts.costs === "yes") add("costs", "Reconcile people costs with the plan",
            "You indicated that people costs are above your internal plan.",
            "Separate recurring commitments from one-off costs before making a new staffing commitment.",
            "Variance against the same period of your internal plan.",
            "Revisit once Finance has explained the largest variances.");
        if (facts.bottleneck === "yes") add("bottleneck", "Unblock routine decisions",
            "You indicated that routine approvals are waiting on the founder or senior lead.",
            "Choose one recurring decision, specify who can make it and when to escalate, then run a two-week trial.",
            "Approval turnaround and unresolved escalations.",
            "Revisit after two weeks, or earlier if escalations increase.");
        const pairedHeadcount = facts.previousHeadcount !== null && facts.currentHeadcount !== null;
        if (pairedHeadcount && facts.previousHeadcount !== facts.currentHeadcount) {
            const addedPeople = facts.currentHeadcount > facts.previousHeadcount;
            add("headcount", addedPeople ? "Check management capacity for a larger team" : "Check ownership after a smaller team",
                `Reported headcount changed from ${facts.previousHeadcount} to ${facts.currentHeadcount}.`,
                addedPeople ? "Check whether team leads have time for coaching, onboarding and decisions before assuming another layer is needed."
                    : "List critical responsibilities and check whether each still has an owner with enough time.",
                addedPeople ? "Onboarding backlog and time managers can give to coaching." : "Critical work without an owner or due date.",
                "Revisit at the next operating review with the people accountable for delivery.");
        }
        const pairedLayers = facts.previousLayers !== null && facts.currentLayers !== null;
        if (pairedLayers && facts.previousLayers !== facts.currentLayers) add("layers", "Check how the new reporting structure works",
            `Reported layers changed from ${facts.previousLayers} to ${facts.currentLayers}.`,
            "Map who decides and who escalates for one recurring cross-team decision before changing any more reporting lines.",
            "Number of handoffs and time from request to decision.",
            "Revisit after tracing the same decision through several real cases.");
        if (facts.rollout === "yes") add("rollout", "Assign launch ownership before expanding",
            "You indicated that a new market or service launch is planned.",
            "Name one accountable role and list the skills and capacity needed for the first milestone.",
            "Milestones with an accountable role and unresolved capability gaps.",
            "Revisit before the next launch commitment.");
        if (facts.funding === "yes") add("funding", "Tie new spending to milestones",
            "You indicated that new funding has been confirmed.",
            "Compare staged spending options and identify which milestones would justify releasing the next tranche of hiring or development budget.",
            "Budget committed versus milestone progress.",
            "Revisit at the first milestone or if a major assumption changes.");
        return { facts, unknown, recommendations };
    }

    function validateBaseline(raw) {
        if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return null;
        // Stored data must be canonical numeric counts, never coerced strings or other values.
        const read = (field, max) => typeof raw[field] === "number" ? normalizeCount(raw[field], max) : null;
        const headcount = read("headcount", countFields.currentHeadcount);
        const layers = read("layers", countFields.currentLayers);
        return headcount === null && layers === null ? null : { headcount, layers };
    }

    function bind(window) {
        const document = window.document;
        const byId = (id) => document.getElementById(id);
        const form = byId("strategyForm");
        if (!form) return;
        const controls = form.elements;
        const results = byId("strategyResults");
        const status = byId("strategyStatus");
        const select = (key) => controls.namedItem(key);
        let fictional = false;

        function setStatus(message) { status.textContent = message; }
        function hideResults() { results.hidden = true; }
        function getInputs() {
            const inputs = Object.fromEntries(new window.FormData(form));
            for (const key of Object.keys(countFields)) inputs[key] = select(key).valueAsNumber;
            return inputs;
        }
        function setInputs(values) {
            for (const [key, value] of Object.entries(values)) {
                select(key).value = value === null ? "" : String(value);
            }
        }
        function draftLabel() { return fictional ? "Fictional example. Clear inputs before entering your own facts. " : ""; }

        function render(report) {
            const recommendations = byId("strategyRecommendations");
            recommendations.replaceChildren();
            const { unknown, recommendations: items } = report;
            const summary = byId("strategyResultSummary");
            if (items.length) summary.textContent = draftLabel() + (
                items.length === 1 ? "One review suggested by your inputs."
                    : `${items.length} reviews. Explicit cost pressure and approval delays are listed first; this is a review order, not a risk score.`);
            else summary.textContent = draftLabel() + (unknown.length
                ? "Your answers don’t establish a specific change to review. Add the facts you know before drawing a conclusion."
                : "None of the business changes covered by this check were reported. That does not rule out other issues.");
            for (const item of items) {
                const card = document.createElement("article");
                card.className = "strategy-rec";
                const title = document.createElement("h3");
                title.textContent = item.title;
                card.append(title);
                for (const [label, value] of [
                    ["Why: ", item.why], ["Try: ", item.action], ["Measure: ", item.measure], ["Review when: ", item.revisit]
                ]) {
                    const paragraph = document.createElement("p");
                    const strong = document.createElement("strong");
                    strong.textContent = label;
                    paragraph.append(strong, document.createTextNode(value));
                    card.append(paragraph);
                }
                recommendations.append(card);
            }
            byId("strategyMissing").hidden = !unknown.length;
            byId("strategyMissing").open = !items.length;
            const list = byId("strategyMissingList");
            list.replaceChildren();
            for (const why of unknown) {
                const row = document.createElement("li");
                row.textContent = why;
                list.append(row);
            }
            results.hidden = false;
            byId("strategyResultsTitle").focus();
        }

        form.addEventListener("submit", (event) => {
            event.preventDefault();
            if (!form.reportValidity()) return;
            setStatus("");
            render(assess(getInputs()));
        });
        form.addEventListener("input", () => {
            hideResults();
            setStatus(draftLabel());
        });
        byId("strategyExample").addEventListener("click", () => {
            fictional = true;
            setInputs({
                previousHeadcount: 28, currentHeadcount: 45, previousLayers: 2, currentLayers: 3,
                bottleneck: "yes", funding: "no", costs: "no", rollout: "no"
            });
            hideResults();
            setStatus(draftLabel());
        });
        byId("strategyClear").addEventListener("click", () => {
            fictional = false;
            form.reset();
            hideResults();
            setStatus("Inputs cleared. This does not delete a saved baseline.");
        });
        byId("strategySave").addEventListener("click", () => {
            if (fictional) return setStatus("Fictional inputs weren’t saved. Clear them before entering your company’s baseline.");
            if (!select("currentHeadcount").reportValidity() || !select("currentLayers").reportValidity()) return;
            const { facts } = assess(getInputs());
            if (facts.currentHeadcount === null && facts.currentLayers === null)
                return setStatus("Enter a current headcount or number of reporting layers before saving.");
            try {
                window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ headcount: facts.currentHeadcount, layers: facts.currentLayers }));
                setStatus("Current counts saved in this browser.");
            } catch {
                setStatus("This browser did not let GrowWithHR save a baseline. You can still use the tool without saving.");
            }
        });
        byId("strategyLoad").addEventListener("click", () => {
            if (fictional) return setStatus("Clear the fictional example before loading a saved baseline.");
            try {
                const baseline = validateBaseline(JSON.parse(window.localStorage.getItem(STORAGE_KEY)));
                if (!baseline) return setStatus("No usable baseline is saved in this browser.");
                setInputs({ previousHeadcount: baseline.headcount, previousLayers: baseline.layers });
                hideResults();
                setStatus("Saved baseline loaded into the previous counts.");
            } catch {
                setStatus("The saved baseline could not be read. You can enter previous counts manually.");
            }
        });
        byId("strategyDelete").addEventListener("click", () => {
            try {
                window.localStorage.removeItem(STORAGE_KEY);
                setStatus("Saved baseline deleted from this browser. Counts already entered in the form are unchanged.");
            } catch {
                setStatus("The saved baseline could not be deleted here. To remove it, clear this site’s data in your browser.");
            }
        });
    }

    return { assess, normalizeCount, validateBaseline, bind };
});
