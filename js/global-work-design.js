(function () {
  "use strict";

  const MAX_ROWS = 12;
  const modes = { human: "Human-led", assist: "AI-assisted candidate", automate: "Automation candidate", review: "Needs review before any AI use" };
  const clean = value => typeof value === "string" ? value.normalize("NFC").trim().replace(/\s+/g, " ") : "";
  const key = value => clean(value).toLowerCase();
  const roles = value => {
    const unique = new Map();
    for (const role of (typeof value === "string" ? value.split(/[,;\n]/) : []).map(clean).filter(Boolean)) {
      if (!unique.has(key(role))) unique.set(key(role), role);
    }
    return Array.from(unique.values());
  };
  const steps = {
    human: "Keep the task with people. Define what good execution looks like.",
    assist: "Trial AI on sample inputs. A named human role checks its output before it is used.",
    automate: "Pilot only in a sandbox after owner approval. Define exceptions, manual fallback and a way to stop the pilot.",
    review: "Keep this task with people for now. Confirm data permissions, impacts and an accountable reviewer before trialling AI."
  };

  function workPlan(rows) {
    const MAX_TEAM_HOURS = 10000;
    const totals = { human: 0, assist: 0, automate: 0, review: 0 };
    const lines = rows.slice(0, MAX_ROWS).map(row => {
      const name = clean(row.name);
      const owner = clean(row.owner);
      const criterion = clean(row.criterion);
      const effort = clean(row.hours);
      const hours = /^\d+(?:\.\d{1,2})?$/.test(effort) && Number(effort) <= MAX_TEAM_HOURS ? Number(effort) : null;
      const notes = [];
      const mode = ["human", "assist", "automate"].includes(row.mode) ? row.mode : "human";
      let status = mode;
      if (mode !== "human") {
        if (row.sensitivity !== "routine") notes.push("Sensitivity is restricted, consequential or not confirmed.");
        if (!owner) notes.push("Name the role responsible for human review.");
        if (!criterion) notes.push("Define a success criterion for the trial.");
        if (notes.length) status = "review";
      }
      if (hours === null) notes.push("Current effort not included: enter a number from 0 to 10,000 hours per week, with up to two decimal places.");
      else totals[status] += hours;
      return { name, owner, criterion, hours, status, label: modes[status], notes, action: steps[status] };
    });
    for (const mode of Object.keys(totals)) totals[mode] = Math.round(totals[mode] * 100) / 100;
    return { lines, totals };
  }

  const raci = { r: "Responsible", a: "Accountable", c: "Consulted", i: "Informed" };

  function rolePlan(rows) {
    const counts = new Map();
    for (const { name } of rows.slice(0, MAX_ROWS)) counts.set(key(name), (counts.get(key(name)) || 0) + 1);
    const charters = new Map();
    const lines = rows.slice(0, MAX_ROWS).map(row => {
      const name = clean(row.name);
      const assignments = Object.fromEntries(Object.keys(raci).map(kind => [kind, roles(row[kind])]));
      const issues = [];
      if ((counts.get(key(name)) || 0) > 1) issues.push("Duplicate decision name: combine the entries or clarify their distinct scope.");
      if (assignments.a.length === 0) issues.push("Missing decision owner: name one Accountable role.");
      if (assignments.a.length > 1) issues.push("Overlapping decision rights: more than one Accountable role is named.");
      if (!assignments.r.length) issues.push("Missing delivery responsibility: name at least one Responsible role.");
      const conflicting = new Set();
      for (const kind of ["c", "i"]) {
        const upper = kind === "c" ? ["r", "a"] : ["r", "a", "c"];
        for (const candidate of assignments[kind]) {
          if (upper.some(other => assignments[other].some(role => key(role) === key(candidate)))) {
            conflicting.add(candidate);
          }
        }
      }
      if (conflicting.size) issues.push("Review overlapping consultation or notification assignments for: " + [...conflicting].join(", ") + ".");
      if (!issues.length) for (const [kind, assigned] of Object.entries(assignments)) for (const role of assigned) {
        if (!charters.has(key(role))) charters.set(key(role), { role, r: [], a: [], c: [], i: [] });
        charters.get(key(role))[kind].push(name);
      }
      return { name, assignments, issues };
    });
    return { lines, charters: [...charters.values()] };
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { MAX_ROWS, workPlan, rolePlan };
  if (typeof document === "undefined") return;

  const $ = id => document.getElementById(id);
  const work = $("wd-work-form");
  const role = $("wd-role-form");
  if (!work || !role) return;
  const element = (tag, content, attrs = {}) => {
    const node = document.createElement(tag);
    if (content) node.textContent = content;
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    return node;
  };
  const workFields = [
    ["name", "Task name"],
    ["hours", "Current hours per week", "number"],
    ["mode", "Proposed way of working", { human: "Human-led", assist: "AI-assisted trial", automate: "Automation trial" }],
    ["sensitivity", "Data and decision sensitivity", { unknown: "Not confirmed", routine: "Routine, low-risk task", restricted: "Confidential, sensitive or consequential" }],
    ["owner", "Human review role"],
    ["criterion", "Trial success criterion"]
  ];
  const roleFields = [["name", "Decision or work outcome"], ...Object.entries(raci)];
  const examples = {
    work: [
      { name: "Draft a weekly delivery summary", hours: "4", mode: "assist", sensitivity: "routine", owner: "Delivery Lead", criterion: "Check all milestones against source notes" },
      { name: "Decide performance outcomes", hours: "3", mode: "human", sensitivity: "restricted", owner: "People Lead", criterion: "Use the approved human review process" },
      { name: "Route public help requests", hours: "2", mode: "automate", sensitivity: "routine", owner: "Operations Lead", criterion: "Correct queue on 19 of 20 sample requests" }
    ],
    role: [
      { name: "Approve delivery scope changes", r: "Delivery Lead", a: "Delivery Lead", c: "Finance Lead", i: "Founder" },
      { name: "Approve new manager headcount", r: "People Lead", a: "Founder, Finance Lead", c: "Delivery Lead", i: "" }
    ]
  };
  const ids = {
    work: { list: $("wd-tasks"), form: work, error: $("wd-task-error"), result: $("wd-work-result"), add: $("wd-add-task"), example: $("wd-example-task"), fields: workFields, label: "Task" },
    role: { list: $("wd-decisions"), form: role, error: $("wd-role-error"), result: $("wd-role-result"), add: $("wd-add-decision"), example: $("wd-example-decision"), fields: roleFields, label: "Decision" }
  };

  function status(message) { $("wd-status").textContent = message; }
  function invalidate(type) {
    const state = ids[type];
    state.result.hidden = true;
    state.error.hidden = true;
    status("");
  }
  function update(type) {
    const { list, add, example, label } = ids[type];
    [...list.children].forEach((entry, i) => {
      entry.querySelector("legend").textContent = label + " " + (i + 1);
      const remove = entry.querySelector("button");
      remove.setAttribute("aria-label", "Remove " + label.toLowerCase() + " " + (i + 1));
      remove.disabled = list.children.length === 1;
    });
    add.disabled = list.children.length >= MAX_ROWS;
    example.disabled = list.children.length + examples[type].length > MAX_ROWS;
  }
  function addEntry(type, data = {}, focus = false) {
    const { list, fields, label } = ids[type];
    if (list.children.length >= MAX_ROWS) return;
    const entry = element("fieldset", "", { class: "wd-entry" });
    entry.append(element("legend", label));
    const fieldsBox = element("div", "", { class: "wd-fields" });
    for (const [name, title, kind] of fields) {
      const field = element("label", title);
      let input;
      if (typeof kind === "object") {
        input = element("select", "", { "data-field": name });
        for (const [value, description] of Object.entries(kind)) input.append(element("option", description, { value }));
      } else {
        input = element("input", "", { "data-field": name, type: kind || "text", autocomplete: "off" });
        if (kind === "number") {
          input.setAttribute("min", "0");
          input.setAttribute("max", "10000");
          input.setAttribute("step", "0.01");
        } else {
          input.setAttribute("maxlength", type === "role" && name !== "name" ? "240" : "160");
        }
      }
      if (Object.hasOwn(data, name)) input.value = data[name];
      field.append(input);
      if (type === "role" && name !== "name") field.append(element("small", name === "a" ? "One role title" : "Use commas between role titles"));
      fieldsBox.append(field);
    }
    entry.append(fieldsBox);
    const remove = element("button", "Remove", { type: "button", class: "wd-secondary" });
    remove.addEventListener("click", () => {
      const next = entry.nextElementSibling || entry.previousElementSibling;
      entry.remove();
      invalidate(type);
      update(type);
      next?.querySelector("input").focus();
    });
    entry.append(remove);
    list.append(entry);
    update(type);
    if (focus) entry.querySelector("input").focus();
  }
  function toRows(type) {
    return [...ids[type].list.children].map(entry => Object.fromEntries([...entry.querySelectorAll("[data-field]")].map(input => [input.dataset.field, input.value])));
  }
  function isBlank(type, row) {
    return !Object.entries(row).some(([k, v]) => v.trim() && !(type === "work" && ((k === "mode" && v === "human") || (k === "sensitivity" && v === "unknown"))));
  }
  function outputWork(data) {
    const target = $("wd-work-lines");
    const totals = $("wd-work-totals");
    const formatter = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
    totals.replaceChildren(...Object.entries(data.totals).map(([mode, hours]) => {
      const group = data.lines.filter(line => line.status === mode);
      const missing = group.filter(line => line.hours === null).length;
      const display = !group.length ? "no tasks" : missing === group.length ? "not estimated"
        : formatter.format(hours) + " h/week" + (missing ? " (partial)" : "");
      return element("li", modes[mode] + ": " + display);
    }));
    target.replaceChildren(...data.lines.map(line => {
      const card = element("article");
      card.append(element("h4", line.name), element("p", line.label + " · " + (line.hours === null ? "Hours not estimated" : formatter.format(line.hours) + " h/week")), element("p", line.action));
      if (line.owner) card.append(element("p", "Human review: " + line.owner));
      if (line.criterion) card.append(element("p", "Trial criterion: " + line.criterion));
      for (const note of line.notes) card.append(element("p", note));
      return card;
    }));
  }
  function outputRoles(data) {
    $("wd-role-lines").replaceChildren(...data.lines.map(line => {
      const card = element("article");
      card.append(element("h4", line.name));
      for (const [kind, assigned] of Object.entries(line.assignments)) card.append(element("p", raci[kind] + ": " + (assigned.join(", ") || "Not assigned")));
      const issues = element("ul");
      for (const issue of line.issues) issues.append(element("li", issue));
      card.append(line.issues.length ? issues : element("p", "One accountable role with delivery responsibility assigned."));
      return card;
    }));
    const charters = $("wd-charters");
    if (!data.charters.length) charters.replaceChildren(element("p", "No draft charters yet. Resolve the flagged decisions first."));
    else charters.replaceChildren(...data.charters.map(charter => {
      const card = element("article");
      card.append(element("h4", charter.role));
      for (const kind of Object.keys(raci)) if (charter[kind].length) card.append(element("p", raci[kind] + ": " + charter[kind].join("; ")));
      return card;
    }));
  }

  for (const type of Object.keys(ids)) {
    const { list, form, error, result, add, example } = ids[type];
    addEntry(type);
    add.addEventListener("click", () => { invalidate(type); addEntry(type, {}, true); });
    example.addEventListener("click", () => {
      invalidate(type);
      if (list.children.length === 1 && isBlank(type, toRows(type)[0])) list.replaceChildren();
      for (const row of examples[type]) addEntry(type, row);
      status("Added fictional " + (type === "work" ? "tasks." : "decisions."));
    });
    form.addEventListener("input", () => invalidate(type));
    form.addEventListener("submit", event => {
      event.preventDefault();
      invalidate(type);
      const all = toRows(type);
      const rows = all.filter(row => !isBlank(type, row));
      const firstUnnamed = all.findIndex(row => !isBlank(type, row) && !clean(row.name));
      if (!rows.length || firstUnnamed >= 0) {
        error.textContent = "Enter a name for each " + (type === "work" ? "task" : "decision") + " you want to review.";
        error.hidden = false;
        list.children[Math.max(0, firstUnnamed)].querySelector("input").focus();
        return;
      }
      if (type === "work") outputWork(workPlan(rows));
      else outputRoles(rolePlan(rows));
      result.hidden = false;
      result.focus();
    });
  }
  $("wd-clear").addEventListener("click", () => {
    for (const type of Object.keys(ids)) {
      invalidate(type);
      ids[type].list.replaceChildren();
      ids[type].result.querySelectorAll(".wd-output, .wd-metrics").forEach(node => node.replaceChildren());
      addEntry(type);
    }
    status("Both plans cleared.");
  });
})();
