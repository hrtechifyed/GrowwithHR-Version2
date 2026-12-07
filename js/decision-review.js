(function () {
    "use strict";

    const core = window.DecisionReviewCore;
    const el = id => document.getElementById(id);
    const form = el("decision-review-form");
    if (!core || !form) return;

    const picker = el("review-drafts");
    const taskList = el("review-tasks");
    const persistence = el("review-persist");
    const clearButton = el("review-clear");
    const error = el("review-error");
    const status = el("review-status");
    const formFields = [...Object.keys(core.fields), "reviewDate", "next"];
    const fields = Object.fromEntries(formFields.map(field => [field, form.querySelector('[data-field="' + field + '"]')]));

    function id() {
        return Array.from(window.crypto.getRandomValues(new Uint32Array(4)), item => item.toString(16).padStart(8, "0")).join("");
    }

    function blank() {
        return { id: id(), tasks: [] };
    }

    function readDevice() {
        try {
            const raw = window.localStorage.getItem(core.storageKey);
            return { raw, ...core.decode(raw) };
        } catch {
            return { raw: null, drafts: [], unavailable: true };
        }
    }

    let device = readDevice();
    let drafts = new Map(device.drafts.map(draft => [draft.id, draft]));
    let current = "";
    let dirty = false;
    const volatile = new Set();

    function report(message, fieldId) {
        status.textContent = "";
        error.textContent = message;
        error.hidden = !message;
        if (fieldId) el(fieldId)?.focus();
    }

    function announce(message) {
        report("");
        status.textContent = message;
    }

    function describeDevice() {
        persistence.disabled = !!(device.unavailable || device.invalid);
        if (persistence.disabled) persistence.checked = false;
        clearButton.disabled = device.unavailable || device.raw === null;
    }

    function syncPicker() {
        picker.replaceChildren(new Option(drafts.size ? "Select a saved decision" : "No drafts saved", ""));
        for (const draft of drafts.values()) picker.add(new Option(draft.title, draft.id));
        picker.value = drafts.has(current) ? current : "";
        el("review-delete").disabled = !drafts.has(current);
        describeDevice();
    }

    function replaceDeviceState(next) {
        const oldIds = new Set(device.drafts.map(draft => draft.id));
        device = next;
        const present = new Set(device.drafts.map(draft => draft.id));
        for (const key of oldIds) {
            if (!present.has(key) && !volatile.has(key)) drafts.delete(key);
        }
        for (const draft of device.drafts) {
            if (!volatile.has(draft.id)) drafts.set(draft.id, draft);
        }
    }

    // Re-read before each write so a change in another tab is not silently overwritten.
    function writeDevice(nextDrafts, clearAll = false) {
        const latest = readDevice();
        if (latest.unavailable) {
            device = latest;
            describeDevice();
            report("This browser blocked device storage. Uncheck device saving and save in this tab, or download a brief.");
            return false;
        }
        if (latest.raw !== device.raw) {
            replaceDeviceState(latest);
            syncPicker();
            report("Saved drafts changed in another tab. Your current edits are still here. Reopen the saved version to check it, or deliberately retry this action.");
            return false;
        }
        if (latest.invalid && !clearAll) {
            report("The device draft could not be read. Clear device drafts first, or save in this tab instead.");
            return false;
        }
        try {
            if (nextDrafts.length) window.localStorage.setItem(core.storageKey, core.encode(nextDrafts));
            else window.localStorage.removeItem(core.storageKey);
            replaceDeviceState(readDevice());
            return true;
        } catch {
            report("Couldn't change browser storage. Your edits are still here. You can download a brief.");
            return false;
        }
    }

    function taskInput(row, label, key, type, taskId, value) {
        const field = document.createElement(type === "select" ? "select" : "input");
        const caption = document.createElement("label");
        const group = document.createElement("div");
        field.id = "review-task-" + key + "-" + taskId;
        field.dataset.taskField = key;
        caption.htmlFor = field.id;
        caption.textContent = label;
        if (type !== "select") {
            field.type = type;
            if (type === "checkbox") field.checked = value === true;
            else {
                field.value = value || "";
                if (type === "date") {
                    field.min = "1900-01-01";
                    field.max = "9999-12-31";
                }
                if (type === "text") field.maxLength = key === "title" ? 160 : 100;
            }
        }
        if (type === "checkbox") {
            caption.className = "review-check";
            caption.prepend(field);
            row.append(caption);
        } else {
            group.append(caption, field);
            row.append(group);
        }
        return field;
    }

    function renderTasks(tasks) {
        taskList.replaceChildren();
        for (const [index, task] of tasks.entries()) {
            const row = document.createElement("section");
            row.className = "review-task";
            row.dataset.task = task.id;
            const heading = document.createElement("h3");
            heading.id = "review-task-heading-" + task.id;
            heading.textContent = "Action " + (index + 1);
            row.setAttribute("aria-labelledby", heading.id);
            const inputs = document.createElement("div");
            inputs.className = "review-grid";
            row.append(heading, inputs);
            taskInput(inputs, "Action name", "title", "text", task.id, task.title);
            taskInput(inputs, "Action owner (role)", "owner", "text", task.id, task.owner);
            taskInput(inputs, "Action due date", "date", "date", task.id, task.date);
            const dependency = taskInput(inputs, "Prerequisite action", "dependency", "select", task.id);
            dependency.add(new Option("None", ""));
            for (const [otherIndex, other] of tasks.entries()) {
                if (other.id !== task.id) dependency.add(new Option("Action " + (otherIndex + 1) + (other.title.trim() ? ": " + other.title.trim() : ""), other.id));
            }
            dependency.value = task.dependency || "";
            taskInput(row, "Action complete", "done", "checkbox", task.id, task.done);
            const remove = document.createElement("button");
            remove.type = "button";
            remove.textContent = "Remove action " + (index + 1);
            remove.addEventListener("click", () => {
                const latest = getTasks();
                if (latest.some(other => other.dependency === task.id) && !window.confirm("Remove this action and clear the other actions' links to it?")) return;
                const remaining = latest.filter(other => other.id !== task.id);
                for (const other of remaining) if (other.dependency === task.id) other.dependency = "";
                renderTasks(remaining);
                dirty = true;
                el("review-add-task").focus();
            });
            row.append(remove);
            taskList.append(row);
        }
        refreshTasks();
    }

    function getTasks() {
        return [...taskList.querySelectorAll("[data-task]")].map(row => {
            const value = key => row.querySelector('[data-task-field="' + key + '"]');
            return { id: row.dataset.task, title: value("title").value, owner: value("owner").value,
                date: value("date").value, dependency: value("dependency").value, done: value("done").checked };
        });
    }

    function refreshTasks() {
        const tasks = getTasks();
        const byId = new Map(tasks.map(task => [task.id, task]));
        for (const select of taskList.querySelectorAll("select")) {
            for (const opt of select.options) {
                if (opt.value) {
                    const index = tasks.indexOf(byId.get(opt.value));
                    const name = tasks[index]?.title.trim();
                    opt.textContent = "Action " + (index + 1) + (name ? ": " + name : "");
                }
            }
        }
        el("review-add-task").disabled = tasks.length >= core.maxTasks;
        const done = tasks.filter(task => task.done).length;
        el("review-progress").textContent = tasks.length ? done + " of " + tasks.length + " actions marked complete." : "No actions yet.";
    }

    function getDraft() {
        const badDate = [...form.querySelectorAll('input[type="date"]')].find(field => !field.validity.valid);
        if (badDate) {
            report("Enter a valid date or leave it blank.", badDate.id);
            return null;
        }
        const input = { id: current, tasks: getTasks() };
        for (const [key, node] of Object.entries(fields)) input[key] = node.value;
        const result = core.validate(input);
        if (!result.draft) report(result.error, result.field);
        return result.draft || null;
    }

    function fill(draft, focus = false) {
        for (const [key, node] of Object.entries(fields)) node.value = draft[key] || "";
        current = draft.id;
        persistence.checked = device.drafts.some(saved => saved.id === current);
        renderTasks(draft.tasks);
        syncPicker();
        dirty = false;
        if (focus) fields.title.focus();
    }

    function confirmDiscard() {
        return !dirty || window.confirm("Discard unsaved changes to this decision?");
    }

    function example() {
        const first = id();
        return {
            id: id(),
            title: "Fictional example: Hire a manager or delegate approvals?",
            alternatives: "Hire a delivery manager now.\nBroaden the existing lead role.\nDelegate routine approvals before committing to a hire.",
            assumptions: "A delivery lead is ready to own routine approvals. High-risk approvals stay with the founder. No salary estimate has been assumed.",
            owner: "Head of Delivery", trial: "Delegate routine approvals on one workstream for two weeks.",
            metric: "Log median approval turnaround and how many approvals are escalated to the founder. Compare to the preceding two weeks.",
            tasks: [
                { id: first, title: "Agree what the delivery lead can approve", owner: "Founder", done: false },
                { id: id(), title: "Collect approval times and escalations", owner: "Delivery lead", dependency: first, done: false }
            ]
        };
    }

    function save() {
        const draft = getDraft();
        if (!draft) return;
        if (!drafts.has(current) && drafts.size >= core.maxDrafts) {
            report("You can keep up to " + core.maxDrafts + " drafts. Download or delete an older draft before saving another one.");
            return;
        }
        const kept = device.drafts.some(saved => saved.id === current);
        if (persistence.checked || kept) {
            const next = device.drafts.filter(saved => saved.id !== current);
            if (persistence.checked) next.push(draft);
            if (next.length > core.maxDrafts) {
                report("Device storage already has " + core.maxDrafts + " decision drafts. Delete one or save in this tab instead.");
                return;
            }
            if (!writeDevice(next)) return;
        }
        if (persistence.checked) volatile.delete(current);
        else volatile.add(current);
        drafts.set(current, draft);
        fill(draft);
        announce(persistence.checked ? "Decision saved on this browser." : "Decision saved in this tab only.");
    }

    function download() {
        const draft = getDraft();
        if (!draft) return;
        const file = new Blob([core.formatBrief(draft)], { type: "text/plain;charset=utf-8" });
        const url = window.URL.createObjectURL(file);
        const link = document.createElement("a");
        link.href = url;
        link.download = "growwithhr-decision-brief.txt";
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => window.URL.revokeObjectURL(url), 10000);
        announce("Text brief prepared. It has not been sent or uploaded.");
    }

    form.addEventListener("submit", event => { event.preventDefault(); save(); });
    form.addEventListener("input", event => { dirty = true; if (taskList.contains(event.target)) refreshTasks(); });
    form.addEventListener("change", () => { dirty = true; });
    el("review-save").addEventListener("click", save);
    el("review-export").addEventListener("click", download);
    el("review-add-task").addEventListener("click", () => {
        const tasks = getTasks();
        if (tasks.length >= core.maxTasks) return;
        const key = id();
        tasks.push({ id: key, title: "", owner: "", date: "", dependency: "", done: false });
        renderTasks(tasks);
        dirty = true;
        el("review-task-title-" + key).focus();
    });
    el("review-new").addEventListener("click", () => {
        if (!confirmDiscard()) return;
        fill(blank(), true);
        announce("New decision. Nothing has been saved.");
    });
    el("review-example").addEventListener("click", () => {
        if (!confirmDiscard()) return;
        fill(example(), true);
        dirty = true;
        announce("Fictional example loaded. Nothing has been saved.");
    });
    picker.addEventListener("change", () => {
        const wanted = drafts.get(picker.value);
        if (!wanted || !confirmDiscard()) { syncPicker(); return; }
        fill(wanted, true);
        announce("Saved decision opened.");
    });
    el("review-delete").addEventListener("click", () => {
        if (!drafts.has(current) || !window.confirm("Delete this decision draft and any unsaved changes? Files already downloaded will not be deleted.")) return;
        if (device.drafts.some(draft => draft.id === current) && !writeDevice(device.drafts.filter(draft => draft.id !== current))) return;
        drafts.delete(current);
        volatile.delete(current);
        fill(blank(), true);
        announce("Decision draft deleted.");
    });
    clearButton.addEventListener("click", () => {
        if (device.unavailable || device.raw === null ||
            !window.confirm("Clear every decision draft kept on this browser? Tab-only drafts and downloaded files will not be removed.")) return;
        const currentWasSaved = device.drafts.some(draft => draft.id === current);
        if (!writeDevice([], true)) return;
        if (currentWasSaved && !volatile.has(current)) fill(blank(), true);
        else syncPicker();
        announce("All device decision drafts cleared. Tab-only drafts and exported files are unchanged.");
    });
    fill(blank());
    if (device.invalid) report("Couldn't read decision drafts kept on this browser. Clear device drafts to reset browser saving, or continue in this tab.");
    else if (device.unavailable) report("Device storage is unavailable. You can still save in this tab or download a brief.");
    else if (device.drafts.length) announce(device.drafts.length + " device draft(s) available in the draft menu.");
}());
