(function () {
  "use strict";
  const areas = Object.freeze([
    { key: "dependencies", title: "Critical-role backup", evidence: "Role coverage map and a tested handover", action: "Name a backup for each critical role and test a handover." },
    { key: "succession", title: "Succession planning", evidence: "Readiness criteria and a review date", action: "Agree readiness criteria and schedule a succession review." },
    { key: "cost", title: "Workforce cost and hiring plan", evidence: "Approved hiring plan and stated cost assumptions", action: "Reconcile the hiring plan to the budget with finance." },
    { key: "scalability", title: "Decision ownership and scale", evidence: "Decision owners and escalation routes", action: "Map who decides, who executes, and when to escalate." },
    { key: "records", title: "People documentation", evidence: "Inventory of records with review ownership", action: "Make a documentation inventory and assign a review owner." },
    { key: "governance", title: "People governance and oversight", evidence: "Recent board review and dated action log", action: "Agree what leadership reviews and who closes the resulting actions." }
  ].map(Object.freeze));
  const statuses = Object.freeze({ unreviewed: "Not reviewed", gap: "Gap identified", evidence: "Evidence recorded" });
  const metrics = Object.freeze({
    span: Object.freeze({ title: "Employees per people manager", unit: "employees per manager", max: 1e6, decimals: 2, definition: "Total employees divided by people managers with formal people accountability. Use the same inclusion rules and measurement dates." }),
    attrition: Object.freeze({ title: "Employee attrition", unit: "%", max: 100, decimals: 2, definition: "Departures divided by average headcount over the same period. Match the period length and type of departures included." }),
    revenue: Object.freeze({ title: "Revenue per employee", unit: "currency", max: 1e9, decimals: 2, definition: "Recognized annual revenue divided by average annual headcount. Use the same currency, revenue basis and headcount definition." }),
    peopleCost: Object.freeze({ title: "People cost per employee", unit: "currency", max: 1e9, decimals: 2, definition: "Annual fully loaded people cost divided by average annual headcount. Match the expense categories and headcount definition." })
  });
  const currencies = Object.freeze(Intl.supportedValuesOf?.("currency") || ["AUD", "BRL", "CAD", "CHF", "CNY", "EUR", "GBP", "INR", "JPY", "MXN", "SGD", "USD", "ZAR"]);
  function clean(value, max) {
    return typeof value === "string" ? value.trim().slice(0, max) : "";
  }
  function buildBoard(input = {}) {
    const entries = areas.map((area) => {
      const row = input[area.key] || {};
      const note = clean(row.note, 240);
      const status = row.status === "gap" || (row.status === "evidence" && note) ? row.status : "unreviewed";
      return { ...area, status, note };
    });
    const missingEvidence = areas.filter((area) => input[area.key]?.status === "evidence" && !clean(input[area.key]?.note, 240));
    const review = entries.filter((entry) => entry.status !== "evidence");
    return { entries, missingEvidence, review, reviewed: entries.filter((entry) => entry.status !== "unreviewed").length };
  }
  function printableBoard(board) {
    return [
      "GrowWithHR | Board readiness discussion brief",
      "Scope: Global business governance; not verified due diligence, legal advice, or a compliance certificate.",
      "Statuses reflect the submitter’s entries, not GrowWithHR verification.",
      "",
      ...board.entries.map((entry) => [
        entry.title + ": " + statuses[entry.status],
        entry.note ? "Note: " + entry.note : "",
        entry.status === "evidence" ? "Next: Confirm the evidence is current before sharing." : "Next: " + entry.action,
        ""
      ].filter((line, i) => line || i === 3).join("\n"))
    ].join("\n");
  }
  function strictNumber(value, max) {
    if (typeof value !== "string" && typeof value !== "number") return null;
    const candidate = String(value).trim();
    if (!/^(?:[0-9]+(?:\.[0-9]{1,6})?|\.[0-9]{1,6})$/.test(candidate)) return null;
    const n = Number(candidate);
    return Number.isFinite(n) && n <= max ? n : null;
  }
  function compare(input = {}) {
    if (!Object.hasOwn(metrics, input.metric)) return { error: "Choose a metric." };
    const metric = metrics[input.metric];
    const company = strictNumber(input.company, metric.max);
    const reference = strictNumber(input.reference, metric.max);
    if (company === null || reference === null) return { error: "Enter two non-negative numbers within the metric’s range. Percentages must be between 0 and 100." };
    const source = clean(input.source, 180);
    const scope = clean(input.scope, 180);
    const period = clean(input.period, 100);
    const limitations = clean(input.limitations, 240);
    if (!(source && scope && period && limitations)) return { error: "Enter the reference source, peer scope, period and limitations." };
    if (metric.unit === "currency" && !currencies.includes(input.currency)) return { error: "Choose the same currency for both values." };
    if (input.comparable !== true) return { error: "Confirm that both inputs use comparable definitions, periods and units." };
    const exactDelta = Math.round(company * 1e6) - Math.round(reference * 1e6);
    const difference = Math.sign(exactDelta) * Math.round(Math.abs(exactDelta) / 10 ** (6 - metric.decimals)) / 10 ** metric.decimals;
    return {
      metric, company, reference, difference: difference || 0, source, scope, period, limitations,
      currency: metric.unit === "currency" ? input.currency : null
    };
  }
  function format(n, decimals) {
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: decimals }).format(n);
  }
  function download(text) {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "growwithhr-board-discussion-brief.txt";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function add(parent, tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }
  function init() {
    const boardForm = document.querySelector("#globalBoardForm");
    if (!boardForm) return;
    const results = document.querySelector("#globalBoardResult");
    const summary = document.querySelector("#globalBoardSummary");
    const boardList = document.querySelector("#globalBoardNotes");
    const boardError = document.querySelector("#globalBoardError");
    const benchForm = document.querySelector("#globalBenchmarkForm");
    const benchmarkResult = document.querySelector("#globalBenchmarkResult");
    const benchmarkError = document.querySelector("#globalBenchmarkError");
    const benchmarkList = document.querySelector("#globalBenchmarkNotes");
    const metricSelector = document.querySelector("#boardMetric");
    const definition = document.querySelector("#boardMetricDefinition");
    const currencyField = document.querySelector("#boardCurrencyField");
    let boardBrief = null;
    const updateDefinition = () => {
      const metric = metrics[metricSelector.value];
      definition.textContent = metric ? metric.definition : "Use the same definition and reporting basis for both values.";
      currencyField.hidden = metric?.unit !== "currency";
    };
    const invalidateBoard = () => {
      boardError.textContent = "";
      boardList.replaceChildren();
      results.hidden = true;
      boardBrief = null;
    };
    const invalidateBenchmark = () => {
      benchmarkList.replaceChildren();
      benchmarkResult.hidden = true;
      benchmarkError.textContent = "";
    };
    boardForm.addEventListener("input", invalidateBoard);
    benchForm.addEventListener("input", invalidateBenchmark);
    metricSelector.addEventListener("change", updateDefinition);
    for (const currency of currencies) document.querySelector("#boardCurrency").add(new Option(currency, currency));
    boardForm.addEventListener("submit", (event) => {
      event.preventDefault();
      invalidateBoard();
      const data = new FormData(boardForm);
      const board = buildBoard(Object.fromEntries(areas.map(({ key }) => [key, { status: data.get(key), note: data.get(key + "-note") }])));
      if (board.missingEvidence.length) {
        const first = board.missingEvidence[0];
        boardError.textContent = "Add an evidence note or change the status for: " + board.missingEvidence.map((area) => area.title).join("; ") + ".";
        document.getElementById(first.key + "-note").focus();
        return;
      }
      summary.textContent = board.review.length === 0
        ? "Evidence notes entered for all six areas. This is not a verified readiness conclusion."
        : board.review.length + " of six areas still have a gap or have not been reviewed.";
      for (const row of board.entries) {
        const item = add(boardList, "li", "");
        add(item, "strong", row.title + " · " + statuses[row.status]);
        if (row.note) add(item, "p", row.note);
        add(item, "p", row.status === "evidence" ? "Confirm the evidence is current before sharing." : row.action);
      }
      boardBrief = printableBoard(board);
      results.hidden = false;
      results.focus();
    });
    boardForm.addEventListener("reset", invalidateBoard);
    document.querySelector("#globalBoardDownload").addEventListener("click", () => { if (boardBrief) download(boardBrief); });
    benchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      invalidateBenchmark();
      const input = Object.fromEntries(new FormData(benchForm));
      input.comparable = input.comparable === "on";
      const result = compare(input);
      if (result.error) {
        benchmarkError.textContent = result.error;
        benchmarkError.focus();
        return;
      }
      const { metric, currency, company, reference, difference, source, scope, period, limitations } = result;
      const unit = metric.unit === "currency" ? " " + currency : metric.unit === "%" ? "%" : " " + metric.unit;
      const deltaUnit = metric.unit === "%" ? " percentage points" : unit;
      const values = [
        metric.title + ": " + format(company, metric.decimals) + unit + " vs " + format(reference, metric.decimals) + unit + " (reference).",
        difference === 0 ? "No difference at the shown precision." : format(Math.abs(difference), metric.decimals) + deltaUnit + (difference < 0 ? " below" : " above") + " the entered reference.",
        "Source: " + source, "Peer scope: " + scope, "Period: " + period, "Limitations: " + limitations
      ];
      for (const value of values) add(benchmarkList, "li", value);
      benchmarkResult.hidden = false;
      benchmarkResult.focus();
    });
    benchForm.addEventListener("reset", () => {
      invalidateBenchmark();
      setTimeout(updateDefinition, 0);
    });
    updateDefinition();
    for (const form of [boardForm, benchForm]) form.querySelector("button[type=submit]").disabled = false;
    document.querySelector("#gbrLoadWarning").hidden = true;
  }

  if (typeof module === "object" && module.exports) module.exports = { areas, metrics, buildBoard, printableBoard, compare };
  if (typeof document !== "undefined") init();
}());
