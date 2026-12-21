(() => {
  "use strict";
  const key = "growwithhr.indiaReviewScope.v1";
  const copy = Object.freeze({
    india: "Use facts about your India operations only. Findings and optional review reminders are for India only.",
    mixed: "Use only the entity, workforce and locations in India. Exclude other countries’ people, sites and policies.",
    outside: "This assessment is not available for operations outside India. No India rules or review reminders apply here.",
    unknown: "Confirm whether your scope includes India operations before using this assessment. We won’t assume India."
  });
  function state(value) {
    const mode = Object.prototype.hasOwnProperty.call(copy, value) ? value : "";
    return { mode, allowed: mode === "india" || mode === "mixed", message: copy[mode] || "Choose an India scope to start or resume." };
  }
  function mount(doc, storage) {
    const select = doc.getElementById("indiaReviewScope");
    if (!select) return;
    const status = doc.getElementById("indiaReviewStatus");
    const globalLink = doc.getElementById("indiaReviewGlobal");
    const buttons = ["startAssessment", "resumeAssessmentButton", "startAgainButton"].map(id => doc.getElementById(id)).filter(Boolean);
    const workspace = doc.getElementById("conversationWorkspace");
    if (workspace) {
      const notice = doc.createElement("p");
      notice.id = "indiaWorkspaceNotice";
      workspace.prepend(notice);
    }
    const notice = doc.getElementById("indiaWorkspaceNotice");
    try { select.value = state(storage?.getItem(key)).mode; } catch {}
    function update() {
      const response = state(select.value);
      try {
        if (response.mode) storage?.setItem(key, response.mode);
        else storage?.removeItem(key);
      } catch {}
      status.textContent = response.message;
      if (notice) notice.textContent = response.message;
      if (globalLink) globalLink.hidden = !response.mode || response.allowed;
      buttons.forEach(button => { button.disabled = !response.allowed; });
    }
    select.addEventListener("change", update);
    update();
  }
  if (typeof module !== "undefined") module.exports = { state, mount };
  if (typeof document !== "undefined") {
    // This script is deferred in <head>: mount only after the scope selector is parsed.
    const initialize = () => {
      let storage;
      try { storage = window.sessionStorage; } catch {}
      mount(document, storage);
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initialize, { once: true });
    } else {
      initialize();
    }
  }
})();
