(function (root, factory) {
    "use strict";
    const core = factory();
    if (typeof module === "object" && module.exports) module.exports = core;
    else root.DecisionReviewCore = core;
}(typeof globalThis === "object" ? globalThis : this, function () {
    "use strict";

    const fields = Object.freeze({
        title: 160, alternatives: 1200, assumptions: 1200, owner: 100,
        trial: 1200, metric: 700, outcome: 1200, notes: 1200
    });
    const choices = Object.freeze({
        continue: "Keep the change", adjust: "Adjust the trial",
        reverse: "Reverse the change", reopen: "Reopen the decision"
    });
    const storageKey = "growwithhr.decision-review.v1";
    const maxTasks = 12;
    const maxDrafts = 20;

    function clean(value, limit) {
        return (typeof value === "string" ? value : "")
            .replace(/\r\n?/gu, "\n")
            // Preserve normal newlines/tabs and written RTL text, not terminal escapes or bidi overrides.
            .replace(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/gu, "")
            .trim().slice(0, limit).replace(/[\uD800-\uDBFF]$/u, "");
    }

    function validId(value) {
        return typeof value === "string" && /^[A-Za-z0-9_-]{1,64}$/u.test(value);
    }

    function validDate(value) {
        if (typeof value !== "string" || !/^[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}$/u.test(value) || value < "1900-01-01") return false;
        const parsed = Date.parse(value + "T00:00:00Z");
        return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === value;
    }

    function validate(input) {
        if (!input || typeof input !== "object" || !validId(input.id)) return { error: "Couldn't read this decision." };
        const draft = { id: input.id };
        for (const [field, limit] of Object.entries(fields)) draft[field] = clean(input[field], limit);
        if (!draft.title) return { field: "review-title", error: "Enter a decision question." };
        if (input.reviewDate && !validDate(input.reviewDate)) return { field: "review-date", error: "Enter a valid review date." };
        draft.reviewDate = input.reviewDate || "";
        draft.next = typeof input.next === "string" && Object.hasOwn(choices, input.next) ? input.next : "";
        if (draft.next && !draft.outcome) return { field: "review-outcome", error: "Record an observed result before selecting a decision after the trial." };
        if (!Array.isArray(input.tasks) || input.tasks.length > maxTasks) return { error: "This decision can hold up to " + maxTasks + " actions." };
        const taskIds = new Set();
        draft.tasks = [];
        for (const task of input.tasks) {
            if (!task || !validId(task.id) || taskIds.has(task.id)) return { error: "Couldn't read one of the actions." };
            taskIds.add(task.id);
            const title = clean(task.title, 160);
            if (!title) return { field: "review-task-title-" + task.id, error: "Enter a name for each action, or remove the empty action." };
            if (task.date && !validDate(task.date)) return { field: "review-task-date-" + task.id, error: "Enter a valid action due date." };
            if (task.dependency && !validId(task.dependency)) return { error: "An action dependency is invalid." };
            draft.tasks.push({
                id: task.id, title, owner: clean(task.owner, 100), date: task.date || "",
                dependency: task.dependency || "", done: task.done === true
            });
        }

        const byId = new Map(draft.tasks.map(task => [task.id, task]));
        for (const task of draft.tasks) {
            const visited = new Set([task.id]);
            let parentId = task.dependency;
            while (parentId) {
                const parent = byId.get(parentId);
                const field = "review-task-dependency-" + task.id;
                if (!parent) return { field, error: "Choose an existing prerequisite for " + task.title + "." };
                if (visited.has(parentId)) return { field, error: "Action dependencies cannot form a loop." };
                visited.add(parentId);
                if (task.done && !parent.done) return { field: "review-task-done-" + task.id, error: "Complete the prerequisites for " + task.title + " first, or uncheck it." };
                parentId = parent.dependency;
            }
        }
        return { draft };
    }

    function decode(raw) {
        if (raw === null) return { drafts: [] };
        try {
            const envelope = JSON.parse(raw);
            if (!envelope || envelope.version !== 1 || !Array.isArray(envelope.drafts) || envelope.drafts.length > maxDrafts)
                throw new Error("Invalid draft collection");
            const seen = new Set();
            return { drafts: envelope.drafts.map(input => {
                const result = validate(input);
                if (!result.draft || seen.has(result.draft.id)) throw new Error("Invalid draft");
                seen.add(result.draft.id);
                return result.draft;
            }) };
        } catch {
            return { drafts: [], invalid: true };
        }
    }

    function encode(drafts) {
        if (!Array.isArray(drafts) || drafts.length > maxDrafts) throw new Error("Invalid collection");
        const seen = new Set();
        const normalized = drafts.map(input => {
            const result = validate(input);
            if (!result.draft || seen.has(result.draft.id)) throw new Error("Invalid draft");
            seen.add(result.draft.id);
            return result.draft;
        });
        return JSON.stringify({ version: 1, drafts: normalized });
    }

    function formatBrief(draft) {
        const actionLabels = new Map(draft.tasks.map((task, i) => [task.id, i + 1]));
        const line = (label, value) => label + ": " + (value || "Not recorded");
        return [
            "GrowWithHR · Decision and trial brief", "",
            line("Decision question", draft.title), line("Alternatives", draft.alternatives),
            line("Assumptions and trade-offs", draft.assumptions), "",
            line("Decision owner (role)", draft.owner), line("Review date", draft.reviewDate),
            line("Trial", draft.trial), line("Measure", draft.metric), "",
            "Action plan",
            ...(draft.tasks.length ? draft.tasks.map((task, i) =>
                (i + 1) + ". [" + (task.done ? "Done" : "Open") + "] " + task.title +
                (task.owner ? " | Owner: " + task.owner : "") +
                (task.date ? " | Due: " + task.date : "") +
                (task.dependency ? " | After action " + actionLabels.get(task.dependency) : "")
            ) : ["No actions recorded"]), "",
            line("Observed result", draft.outcome), line("Review notes", draft.notes),
            line("Decision after the trial", choices[draft.next] || "Not yet reviewed"), "",
            "This brief records the team's own planning assumptions and observations. Review before sharing."
        ].join("\n") + "\n";
    }

    return Object.freeze({ fields, storageKey, maxTasks, maxDrafts, validate, validDate, decode, encode, formatBrief });
}));
