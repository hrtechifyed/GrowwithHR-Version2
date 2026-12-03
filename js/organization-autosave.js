const FORM_ID = "organizationForm";
const SESSION_KEY = "growwithhr.workspace";
const DRAFT_PREFIX = "growwithhr.organization.draft.v1";
const SAVE_DELAY_MS = 500;
const HISTORY_DRAFT_KEY = "growwithhrOrganizationDraft";
const OWNERSHIP_SELECTOR = "select[data-function-ownership]";

function readWorkspace() {
    try {
        return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
    } catch (_error) {
        return null;
    }
}

function draftKey() {
    const workspace = readWorkspace();
    if (workspace?.reportId) return `${DRAFT_PREFIX}:${workspace.reportId}`;
    // Refresh clears workspace credentials. Keep only this history entry's draft key,
    // so a recovered company's in-progress draft can still be loaded after refresh.
    const previousKey = history.state?.[HISTORY_DRAFT_KEY];
    if (performance.getEntriesByType("navigation")[0]?.type === "reload"
        && typeof previousKey === "string" && previousKey.startsWith(`${DRAFT_PREFIX}:`)) {
        return previousKey;
    }
    return `${DRAFT_PREFIX}:local`;
}

function editableFields(form) {
    return Array.from(form.querySelectorAll("input[id], select[id], textarea[id]")).filter((field) => {
        const type = String(field.getAttribute("type") || "").toLowerCase();
        return !["button", "submit", "reset", "hidden", "file"].includes(type);
    });
}

function readDraft(key) {
    try {
        const parsed = JSON.parse(localStorage.getItem(key) || "null");
        return parsed?.version === 1 && parsed.values && typeof parsed.values === "object" ? parsed : null;
    } catch (_error) {
        return null;
    }
}

function writeDraft(key, form, fields) {
    const values = {};
    fields.forEach((field) => {
        values[field.id] = field.value;
    });
    const ownership = Array.from(form.querySelectorAll(OWNERSHIP_SELECTOR), (select) => ({
        name: select.dataset.functionName,
        value: select.value
    }));
    const savedAt = new Date().toISOString();
    localStorage.setItem(key, JSON.stringify({ version: 1, savedAt, values, ownership }));
    return savedAt;
}

function formatSavedTime(savedAt) {
    try {
        return new Date(savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch (_error) {
        return "just now";
    }
}

function createStatus(form) {
    let status = document.getElementById("organizationAutosaveStatus");
    if (status) return status;

    status = document.createElement("p");
    status.id = "organizationAutosaveStatus";
    status.className = "org-subtle";
    status.setAttribute("aria-live", "polite");
    status.textContent = "Progress is saved automatically in this browser.";

    const intro = form.querySelector(".org-subtle");
    if (intro?.parentNode) intro.insertAdjacentElement("afterend", status);
    else form.prepend(status);
    return status;
}

function restoreDraft(fields, draft) {
    if (!draft) return false;
    let restored = false;
    fields.forEach((field) => {
        if (!Object.prototype.hasOwnProperty.call(draft.values, field.id)) return;
        const value = draft.values[field.id];
        if (value === undefined || value === null) return;
        field.value = String(value);
        restored = true;
    });
    return restored;
}

export function initOrganizationAutosave(renderOwnershipRows) {
    const form = document.getElementById(FORM_ID);
    if (!form || form.dataset.autosaveReady === "true") return;
    form.dataset.autosaveReady = "true";

    const status = createStatus(form);
    const fields = editableFields(form);
    const activeKey = draftKey();
    try {
        history.replaceState({ ...history.state, [HISTORY_DRAFT_KEY]: activeKey }, "");
    } catch (_error) {}

    const draft = readDraft(activeKey);
    const restored = restoreDraft(fields, draft);
    // Department names must be restored before their ownership controls are created.
    renderOwnershipRows();
    if (Array.isArray(draft?.ownership)) {
        const keyFor = (name) => String(name ?? "").trim().toLowerCase();
        const savedOwnership = new Map(draft.ownership.map((item) => [keyFor(item?.name), item?.value]));
        form.querySelectorAll(OWNERSHIP_SELECTOR).forEach((select) => {
            const value = savedOwnership.get(keyFor(select.dataset.functionName));
            if (Array.from(select.options).some((option) => option.value === value)) {
                select.value = value;
            }
        });
    }
    if (restored) {
        status.textContent = `Saved progress restored${draft.savedAt ? ` from ${new Date(draft.savedAt).toLocaleString()}` : ""}.`;
    }

    let timer = null;
    let dirty = false;
    const saveNow = () => {
        if (!dirty) return;
        try {
            const savedAt = writeDraft(activeKey, form, fields);
            dirty = false;
            status.textContent = `Saved automatically · ${formatSavedTime(savedAt)}`;
        } catch (_error) {
            status.textContent = "Automatic save is temporarily unavailable in this browser.";
        }
    };

    const queueSave = (event) => {
        if (!event.target.matches?.("input[id], select[id], textarea[id], " + OWNERSHIP_SELECTOR)) return;
        dirty = true;
        status.textContent = "Saving…";
        window.clearTimeout(timer);
        timer = window.setTimeout(saveNow, SAVE_DELAY_MS);
    };

    form.addEventListener("input", queueSave);
    form.addEventListener("change", queueSave);
    window.addEventListener("pagehide", saveNow);
}
