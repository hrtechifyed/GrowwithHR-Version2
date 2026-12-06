(() => {
  "use strict";

  const form = document.getElementById("betaRequestForm");
  if (!form) return;

  const submit = document.getElementById("betaSubmit");
  const status = document.getElementById("betaStatus");
  const requestType = document.getElementById("betaRequestType");
  const pilot = "founder-decision-review";
  const params = new URLSearchParams(location.search);
  const isPilot = () => requestType?.value === pilot;

  function refreshRequestType() {
    submit.firstChild.textContent = isPilot() ? "Request a decision review " : "Share my company question ";
  }

  if (requestType) {
    if (params.get("intent") === pilot) requestType.value = pilot;
    requestType.addEventListener("change", refreshRequestType);
    refreshRequestType();
  }

  function endpoint() {
    return location.origin === "https://hrtechifyed.github.io"
      ? "https://growwithhr.onrender.com/api/beta-interest"
      : "/api/beta-interest";
  }

  function setStatus(message, state = "") {
    status.textContent = message;
    status.classList.toggle("is-success", state === "success");
    status.classList.toggle("is-error", state === "error");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") || "").trim(),
      email: String(data.get("email") || "").trim(),
      company: String(data.get("company") || "").trim(),
      employees: String(data.get("employees") || "").trim(),
      role: String(data.get("role") || "").trim(),
      question: String(data.get("question") || "").trim(),
      website: String(data.get("website") || "").trim(),
      source: "founding-beta",
      requestType: isPilot() ? pilot : "founding-beta",
      utmSource: String(params.get("utm_source") || "").slice(0, 100),
      utmMedium: String(params.get("utm_medium") || "").slice(0, 100),
      utmCampaign: String(params.get("utm_campaign") || "").slice(0, 100)
    };

    submit.disabled = true;
    setStatus("Sharing your question…");

    try {
      const response = await fetch(endpoint(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
        body: JSON.stringify(payload)
      });

      let body = {};
      try { body = await response.json(); } catch (_error) {}

      if (!response.ok || body.ok !== true) {
        throw new Error(body.error || "We could not send your request.");
      }

      form.reset();
      if (requestType) {
        requestType.value = payload.requestType;
        refreshRequestType();
      }
      setStatus(
        payload.requestType === pilot
          ? "Your review request has been shared with HRTechify. Nothing has been charged."
          : "Thanks — your message has been shared with HRTechify.",
        "success"
      );
    } catch (error) {
      setStatus(
        error?.message ||
          "We could not share your question. You can email hrtechifyed@gmail.com instead.",
        "error"
      );
    } finally {
      submit.disabled = false;
    }
  });
})();
