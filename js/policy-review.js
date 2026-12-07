(() => {
  "use strict";
  const normalize = (value, limit = 2000) => typeof value === "string" ? value.trim().slice(0, limit) : "";
  const india = scope => ["india", "mixed"].includes(scope);
  const evidence = Object.freeze({
    issue: "Current version and issue date",
    authority: "Owner and India workforce coverage",
    communication: "Policy dissemination evidence",
    revisit: "Review and approval evidence"
  });
  function compareDrafts(current, previous) {
    if (!normalize(current, 8000) || !normalize(previous, 8000)) return null;
    const lines = value => new Set(normalize(value, 8000).split(/\r?\n/).map(line => line.trim()).filter(Boolean));
    const now = lines(current), old = lines(previous);
    const added = [...now].filter(line => !old.has(line));
    const removed = [...old].filter(line => !now.has(line));
    return { added, removed };
  }
  function buildBrief(input = {}) {
    const name = normalize(input.policyName, 100);
    if (!name) return "";
    const details = [
      ["Version", input.version, 40],
      ["Owner", input.owner, 100],
      ["Review date", input.reviewDate, 10],
      ["Coverage", input.audience, 220],
      ["Requests, exceptions or concerns", input.process, 2000]
    ];
    const output = [name, ...details.map(([label, value, limit]) => `${label}: ${normalize(value, limit) || "To confirm"}`)];
    const changed = compareDrafts(input.currentDraft, input.previousDraft);
    if (changed) {
      output.push("", "Text comparison (unique lines, not a legal assessment)", "Added:", ...((changed.added.length && changed.added.map(line => "+ " + line)) || ["None"]), "Removed:", ...((changed.removed.length && changed.removed.map(line => "− " + line)) || ["None"]));
    }
    if (india(input.policyScope)) {
      output.push("", "India-only POSH policy evidence for review",
        ...(input.policyScope === "mixed" ? ["Exclude non-India operations and records."] : []),
        ...Object.entries(evidence).map(([key, label]) => `${label}: ${input[key] === "on" ? "Marked available by reviewer" : "Not confirmed"}`),
        "Official India sources: https://hrtechifyed.github.io/GrowwithHR-Version2/official-resources.html#complianceSources");
    }
    output.push("", "Prepared as a review aid. It does not determine legal applicability or certify compliance.");
    return output.join("\n");
  }
  function mount(doc) {
    const form = doc.getElementById("policyReview");
    if (!form) return;
    const result = doc.getElementById("policyResult");
    const panel = doc.getElementById("policyIndiaEvidence");
    const out = doc.getElementById("policyOutput");
    const scope = doc.getElementById("policyScope");
    const name = doc.getElementById("policyName");
    const status = doc.getElementById("policyScopeStatus");
    function syncScope() {
      panel.hidden = panel.disabled = !india(scope.value);
      if (panel.disabled) panel.querySelectorAll("input").forEach(el => { el.checked = false; });
      status.textContent = scope.value === "mixed" ? "Use evidence for India operations only. Do not include other countries." : scope.value === "india"
          ? "Use evidence for India operations only." : "No country-specific checklist is shown without a confirmed India scope.";
    }
    function invalidate() {
      result.hidden = true;
      out.textContent = "";
    }
    form.addEventListener("input", () => { name.setCustomValidity(""); invalidate(); });
    scope.addEventListener("change", () => { syncScope(); invalidate(); });
    form.addEventListener("submit", event => {
      event.preventDefault();
      const brief = buildBrief(Object.fromEntries(new FormData(form)));
      if (!brief) { name.setCustomValidity("Enter a policy name."); name.reportValidity(); return; }
      out.textContent = brief;
      result.hidden = false;
      doc.getElementById("policyResultTitle").focus();
    });
    form.addEventListener("reset", () => { name.setCustomValidity(""); invalidate(); queueMicrotask(syncScope); });
    doc.getElementById("policyDownload").addEventListener("click", () => {
      if (result.hidden || !out.textContent) return;
      const href = URL.createObjectURL(new Blob([out.textContent], { type:"text/plain;charset=utf-8" }));
      const link = doc.createElement("a");
      link.href = href;
      link.download = "growwithhr-policy-review.txt";
      doc.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    });
    syncScope();
  }
  if (typeof module !== "undefined") module.exports = { india, compareDrafts, buildBrief };
  if (typeof document !== "undefined") mount(document);
})();
