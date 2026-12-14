"use strict";

const API = window.NEXORA_API_BASE || "";
const PAGES_MODE = window.NEXORA_PAGES_MODE === true;
const state = { processes: [], lastSimulation: null, comparison: null, editingPid: null, busy: false };
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const fmt = (value, digits = 2) => Number(value).toLocaleString(undefined, { maximumFractionDigits: digits });

async function api(path, options = {}) {
  const response = await fetch(`${API}/api${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try { message = (await response.json()).detail || message; } catch { /* keep status message */ }
    throw new Error(message);
  }
  return response.status === 204 ? null : response.json();
}

function toast(message, error = false) {
  const node = $("#toast");
  node.textContent = message;
  node.classList.toggle("error", error);
  node.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => node.classList.remove("show"), 3600);
}

function setBusy(busy) {
  state.busy = busy;
  $$("button").forEach((button) => { if (!button.dataset.keepEnabled) button.disabled = busy; });
  $("#statusText").textContent = busy ? "CALCULATING" : "READY";
}

function selectedAlgorithm() { return $("#algorithm")?.value || "fcfs"; }
function selectedQuantum() { return Number($("#quantum")?.value || 0); }
function algorithmLabel(value) { return ({ fcfs: "FCFS", sjf: "SJF (Non-Preemptive)", srtf: "SRTF (Preemptive)", priority_np: "Priority (Non-Preemptive)", priority_p: "Priority (Preemptive)", rr: "Round Robin" })[value] || value; }
function priorityAlgorithm(value = selectedAlgorithm()) { return value === "priority_np" || value === "priority_p"; }

function showView(view, clickedButton = null) {
  $$(".view").forEach((node) => node.classList.toggle("active", node.id === view));
  $$(".nav button").forEach((node) => node.classList.toggle("active", node === clickedButton || (!clickedButton && node.dataset.view === view)));
  const labels = { dashboard: "Dashboard", processes: "Process Queue", performance: "Algorithm Comparison Center", calculations: "Calculation Center", about: "About Project" };
  $("#breadcrumb").textContent = labels[view] || "Dashboard";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderProcessRows(target, withActions) {
  const body = $(target);
  if (!state.processes.length) {
    body.innerHTML = `<tr><td colspan="${withActions ? 5 : 4}" class="empty-cell">No processes yet. Add a process to begin.</td></tr>`;
    return;
  }
  body.innerHTML = state.processes.map((process) => `<tr>
    <td class="pid">${escapeHtml(process.pid)}</td><td>${fmt(process.arrival_time)}</td><td>${fmt(process.burst_time)}</td><td>${process.priority == null ? "—" : Number(process.priority)}</td>
    ${withActions ? `<td class="row-actions"><button class="mini-btn" data-action="edit" data-pid="${escapeHtml(process.pid)}">Edit</button><button class="mini-btn danger" data-action="delete" data-pid="${escapeHtml(process.pid)}">Delete</button></td>` : ""}
  </tr>`).join("");
}

function renderProcesses() {
  renderProcessRows("#processTableBody", true);
  renderProcessRows("#dashboardProcessBody", false);
  $("#dashboardQueueCount").textContent = `${state.processes.length} process${state.processes.length === 1 ? "" : "es"}`;
  $("#processQueueCount").textContent = `${state.processes.length} process${state.processes.length === 1 ? "" : "es"}`;
}

function renderMetrics(result) {
  const { metrics } = result;
  $("#cpuValue").innerHTML = `${fmt(metrics.cpu_utilization, 1)}<small>%</small>`;
  $("#waitValue").innerHTML = `${fmt(metrics.average_waiting_time)}<small>units</small>`;
  $("#turnaroundValue").innerHTML = `${fmt(metrics.average_turnaround_time)}<small>units</small>`;
  $("#responseValue").innerHTML = `${fmt(metrics.average_response_time)}<small>units</small>`;
  $("#throughput").innerHTML = `${fmt(metrics.throughput, 3)}<small>/unit</small>`;
  $("#cpuNote").textContent = `${fmt(metrics.busy_time)} busy / ${fmt(metrics.elapsed_time)} elapsed time units`;
  $("#waitNote").textContent = `Mean over ${metrics.process_count} completed processes`;
  $("#turnaroundNote").textContent = `Mean over ${metrics.process_count} completed processes`;
  $("#responseNote").textContent = `First CPU start minus arrival`;
  $("#throughputNote").textContent = `${metrics.process_count} completed / ${fmt(metrics.elapsed_time)} time units`;
}

function learningNote(english, arabic, why) {
  return `<div class="learning-note"><b>ENGLISH · WHY THIS FORMULA</b><div>${escapeHtml(english)} ${escapeHtml(why)}</div><b>شرح بالمصري</b><div class="arabic" lang="ar">${escapeHtml(arabic)}</div></div>`;
}

function formulaCard(title, formula, substitution, answer, explanation) {
  return `<article class="formula-card"><div class="formula-kicker">Calculation</div><div class="formula-title">${escapeHtml(title)}</div><div class="equation">${escapeHtml(formula)}<br>${escapeHtml(substitution)}</div><div class="equation result">= <span class="formula-answer">${escapeHtml(answer)}</span></div>${explanation}</article>`;
}

function renderCalculationCenter(result) {
  const empty = $("#calculationEmpty");
  const content = $("#calculationContent");
  if (!result || !result.processes?.length) {
    empty.hidden = false;
    content.hidden = true;
    return;
  }
  empty.hidden = true;
  content.hidden = false;
  const rows = result.processes;
  const metrics = result.metrics;
  const algorithm = algorithmLabel(result.algorithm);
  $("#calculationContext").innerHTML = `<span class="context-chip">ALGORITHM <strong>${escapeHtml(algorithm)}</strong></span><span class="context-chip">PROCESSES <strong>${metrics.process_count}</strong></span>${result.time_quantum ? `<span class="context-chip">TIME QUANTUM <strong>${fmt(result.time_quantum, 8)} units</strong></span>` : ""}${result.priority_convention ? `<span class="context-chip">PRIORITY RULE <strong>smaller number = higher priority</strong></span>` : ""}<span class="context-chip">TIME BASIS <strong>consistent user-defined units</strong></span>`;

  $("#calculationTableBody").innerHTML = rows.map((row) => `<tr>
    <td class="pid" title="Process identifier">${escapeHtml(row.pid)}</td>
    <td title="Process becomes ready at this time">${fmt(row.arrival_time, 8)}</td>
    <td title="Total CPU time required by this process">${fmt(row.burst_time, 8)}</td>
    <td title="Smaller number means higher priority">${row.priority == null ? "—" : row.priority}</td>
    <td title="Backend recorded first CPU dispatch">${fmt(row.first_start_time, 8)}</td>
    <td title="Backend completion time">${fmt(row.completion_time, 8)}</td>
    <td title="Completion time minus arrival time">${fmt(row.turnaround_time, 8)}</td>
    <td title="Turnaround time minus burst time">${fmt(row.waiting_time, 8)}</td>
    <td title="First start time minus arrival time">${fmt(row.response_time, 8)}</td>
  </tr>`).join("");

  const averages = [
    { title: "Average Turnaround Time", key: "average_turnaround_time", field: "turnaround_time", symbol: "TAT", en: "The total time a process spends in the system, from arrival until completion.", ar: "هو الوقت الكلي اللي العملية قضته من لحظة وصولها لحد ما خلصت تنفيذ.", why: "It measures the complete process lifecycle in the system." },
    { title: "Average Waiting Time", key: "average_waiting_time", field: "waiting_time", symbol: "WT", en: "The time a process spends ready but not executing on the CPU.", ar: "هو الوقت اللي العملية بتكون فيه جاهزة لكنها مش شغالة على المعالج.", why: "It excludes the process's actual CPU burst." },
    { title: "Average Response Time", key: "average_response_time", field: "response_time", symbol: "RT", en: "The delay from arrival until the process receives the CPU for the first time.", ar: "هو وقت التأخير من وصول العملية لحد أول مرة تاخد فيها المعالج.", why: "It shows how quickly the scheduler starts serving a process." },
  ];
  $("#averageFormulaCards").innerHTML = averages.map((item) => {
    const values = rows.map((row) => fmt(row[item.field], 8)).join(" + ");
    const explanation = learningNote(item.en, item.ar, item.why);
    return formulaCard(item.title, `Average ${item.symbol} = Σ ${item.symbol} / Number of Processes`, `( ${values} ) / ${metrics.process_count}`, `${fmt(metrics[item.key], 8)} time units`, explanation);
  }).join("");

  $("#processCalculationCards").innerHTML = rows.map((row) => {
    const relatedDecisions = (result.decisions || []).filter((decision) => decision.pid === row.pid);
    const decisionHtml = relatedDecisions.length ? `<div class="decision-subhead">SCHEDULER DECISIONS FOR ${escapeHtml(row.pid)}</div>${relatedDecisions.map((decision) => `<span class="decision-chip ${decision.preempted_pid ? "preempted" : ""}" title="${escapeHtml(decision.reason)}">t=${fmt(decision.time, 8)} · ${escapeHtml(decision.reason)}</span>`).join("")}` : "";
    return `<details class="process-calculation"><summary><span class="process-id-pill">${escapeHtml(row.pid)}</span><span class="summary-stat"><small>FIRST START</small><b>${fmt(row.first_start_time)}</b></span><span class="summary-stat"><small>COMPLETION</small><b>${fmt(row.completion_time)}</b></span><span class="summary-stat"><small>TURNAROUND</small><b>${fmt(row.turnaround_time)}</b></span><span class="summary-stat"><small>WAITING</small><b>${fmt(row.waiting_time)}</b></span></summary><div class="process-detail"><div class="process-detail-grid">
      <section class="step-equation"><h4>Completion Time (CT)</h4><code>CT = end of final CPU interval</code><code>CT = ${fmt(row.completion_time, 8)}</code><strong>CT = ${fmt(row.completion_time, 8)}</strong></section>
      <section class="step-equation"><h4>Turnaround Time (TAT)</h4><code>TAT = CT − AT</code><code>TAT = ${fmt(row.completion_time, 8)} − ${fmt(row.arrival_time, 8)}</code><strong>TAT = ${fmt(row.turnaround_time, 8)}</strong>${learningNote("Total time from arrival to completion.", "الوقت الكلي من وصول العملية لحد ما تخلص.", "This includes both CPU execution and time waiting in the system.")}</section>
      <section class="step-equation"><h4>Waiting Time (WT)</h4><code>WT = TAT − BT</code><code>WT = ${fmt(row.turnaround_time, 8)} − ${fmt(row.burst_time, 8)}</code><strong>WT = ${fmt(row.waiting_time, 8)}</strong>${learningNote("Time ready but not running.", "وقت ما العملية تكون جاهزة ومش شغالة.", "Subtracting burst time leaves the non-executing portion of turnaround.")}</section>
      <section class="step-equation"><h4>Response Time (RT)</h4><code>RT = First Start − AT</code><code>RT = ${fmt(row.first_start_time, 8)} − ${fmt(row.arrival_time, 8)}</code><strong>RT = ${fmt(row.response_time, 8)}</strong>${learningNote("Delay before the first CPU service.", "وقت التأخير قبل أول تشغيل على المعالج.", "Later preemptions do not change the first response time.")}</section>
      <section class="step-equation"><h4>First CPU Start</h4><code>Recorded by backend at first dispatch</code><strong>${fmt(row.first_start_time, 8)} time units</strong></section>
      <section class="step-equation"><h4>Priority</h4><code>${row.priority == null ? "Not supplied for this scheduling run" : `${result.priority_convention || "Priority is metadata for this algorithm"}`}</code><strong>${row.priority == null ? "—" : `Priority ${row.priority}`}</strong></section>
      </div>${decisionHtml}</div></details>`;
  }).join("");

  const burstValues = rows.map((row) => fmt(row.burst_time, 8)).join(" + ");
  const firstArrival = Math.min(...rows.map((row) => row.arrival_time));
  const idleValues = result.gantt.filter((segment) => segment.pid === null).map((segment) => Math.max(0, Math.min(segment.end, metrics.elapsed_time + firstArrival) - Math.max(segment.start, firstArrival))).filter((duration) => duration > 0).map((duration) => fmt(duration, 8)).join(" + ") || "0";
  const cpuCards = [
    formulaCard("Total Burst Time", "Total Busy Time = Σ BT", `(${burstValues}) = ${fmt(metrics.busy_time, 8)}`, `${fmt(metrics.busy_time, 8)} time units`, learningNote("The sum of all process CPU bursts.", "مجموع أوقات تنفيذ كل العمليات على المعالج.", "This is the CPU time spent doing process work.")),
    formulaCard("Total Idle Time", "Idle Time = Σ idle Gantt intervals", `(${idleValues}) = ${fmt(metrics.idle_time, 8)}`, `${fmt(metrics.idle_time, 8)} time units`, learningNote("The sum of intervals when no process is running.", "مجموع الفترات اللي المعالج مابيكونش فيها بيشغل أي عملية.", "Idle intervals explain the difference between busy and elapsed time.")),
    formulaCard("CPU Utilization", "Utilization = (Busy Time / Elapsed Time) × 100", `(${fmt(metrics.busy_time, 8)} / ${fmt(metrics.elapsed_time, 8)}) × 100`, `${fmt(metrics.cpu_utilization, 8)}%`, learningNote("The percentage of elapsed time spent executing processes.", "نسبة الوقت الكلي اللي المعالج قضاه في تنفيذ العمليات.", "It compares actual busy time with elapsed time, including idle periods.")),
    formulaCard("Throughput", "Throughput = Completed Processes / Elapsed Time", `${metrics.process_count} / ${fmt(metrics.elapsed_time, 8)}`, `${fmt(metrics.throughput, 8)} processes / time unit`, learningNote("How many processes complete per time unit.", "عدد العمليات اللي بتخلص في كل وحدة زمن.", "It describes completion rate for this workload.")),
    formulaCard("Total Elapsed Time", "Elapsed Time = final completion − first arrival", `(${fmt(metrics.elapsed_time + firstArrival, 8)} − ${fmt(firstArrival, 8)})`, `${fmt(metrics.elapsed_time, 8)} time units`, learningNote("The measured span starts when the first process arrives.", "المدة المحسوبة بتبدأ من وقت وصول أول عملية.", "Idle time before the first arrival is outside this measurement window.")),
  ];
  $("#cpuFormulaCards").innerHTML = cpuCards.join("");

  $("#ganttCalculationRows").innerHTML = result.gantt.map((segment, index) => {
    const idle = segment.pid === null;
    const details = idle ? "CPU idle; no ready process was available." : `Process ${escapeHtml(segment.pid)} executes from ${fmt(segment.start, 8)} to ${fmt(segment.end, 8)}.`;
    return `<article class="gantt-interval ${idle ? "idle" : ""}" title="${escapeHtml(details)}"><b>${idle ? "CPU IDLE" : escapeHtml(segment.pid)}</b><span>BLOCK ${index + 1}</span><strong>${fmt(segment.start, 8)} → ${fmt(segment.end, 8)} · duration ${fmt(segment.duration, 8)}</strong></article>`;
  }).join("");

  const algorithmExplanation = {
    fcfs: "FCFS dispatches the earliest-arrived ready process and runs it to completion.",
    sjf: "SJF selects the ready process with the shortest total burst and does not preempt it.",
    srtf: "SRTF selects the smallest remaining burst at each arrival/completion decision; a shorter remaining job may preempt the current process.",
    priority_np: "Priority Non-Preemptive selects the highest-priority ready process (smallest number), then lets it finish.",
    priority_p: "Priority Preemptive selects the highest-priority ready process; a newly available higher priority may preempt the running process.",
    rr: `Round Robin takes the FIFO queue head for up to ${fmt(result.time_quantum, 8)} time units, then requeues unfinished work.`,
  };
  const decisionRows = (result.decisions || []).map((decision) => `<article class="algorithm-explainer"><time>t = ${fmt(decision.time, 8)}</time><p class="${decision.preempted_pid ? "preempt-text" : ""}">${escapeHtml(decision.reason)}</p></article>`).join("");
  $("#algorithmDecisionList").innerHTML = `<article class="algorithm-explainer"><time>${escapeHtml(algorithm)}</time><p>${escapeHtml(algorithmExplanation[result.algorithm] || "The backend applied the selected scheduling policy.")}</p></article>${decisionRows}`;
}

function chartDimensions(result) {
  const max = Math.max(...result.gantt.map((slice) => slice.end), 1);
  const width = Math.max(720, Math.min(100000, Math.ceil(max * 42)));
  return { max, width, height: 135, left: 46, right: 18 };
}

function renderGantt(result, selector) {
  const container = $(selector);
  if (!result || !result.gantt.length) {
    container.innerHTML = `<div class="chart-empty">Run a simulation to generate its Gantt chart.</div>`;
    return;
  }
  const { max, width, height, left, right } = chartDimensions(result);
  const plotWidth = width - left - right;
  const x = (time) => left + (time / max) * plotWidth;
  const tickCount = Math.min(10, Math.max(2, Math.ceil(max)));
  const ticks = Array.from({ length: tickCount + 1 }, (_, index) => max * index / tickCount);
  const grid = ticks.map((tick) => `<line x1="${x(tick)}" y1="20" x2="${x(tick)}" y2="101" stroke="#26304a" stroke-dasharray="3 5"/><text x="${x(tick)}" y="122" fill="#8692ac" font-size="10" text-anchor="middle">${fmt(tick)}</text>`).join("");
  const colorFor = (pid) => { let hash = 0; for (const character of String(pid)) hash = (hash * 31 + character.charCodeAt(0)) >>> 0; return ["#795fea", "#328fe8", "#1fb6aa", "#dc8b35", "#d05b9b", "#6a9b47", "#bd5a49", "#597ac4"][hash % 8]; };
  const bars = result.gantt.map((slice) => {
    const bx = x(slice.start); const bw = Math.max(2, x(slice.end) - bx);
    const idle = slice.pid === null;
    const label = idle ? "CPU idle" : `${slice.pid}: ${fmt(slice.start)}–${fmt(slice.end)} (duration ${fmt(slice.duration)})`;
    return `<g class="gantt-slice" tabindex="0" role="img" aria-label="${escapeHtml(label)}"><title>${escapeHtml(label)}</title><rect x="${bx}" y="34" width="${bw}" height="48" rx="5" fill="${idle ? "#262e43" : colorFor(slice.pid)}" stroke="${idle ? "#59647e" : "#d7d0ff"}"/><text x="${bx + bw / 2}" y="63" fill="#f4f2ff" font-size="${bw > 65 ? 11 : 9}" text-anchor="middle">${bw > 28 ? (idle ? "IDLE" : escapeHtml(slice.pid)) : ""}</text></g>`;
  }).join("");
  const svg = `<svg class="gantt-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Gantt chart for ${escapeHtml(algorithmLabel(result.algorithm))}" xmlns="http://www.w3.org/2000/svg">${grid}${bars}</svg>`;
  container.innerHTML = `<div class="chart-scroll">${svg.replace('<svg ', `<svg style="width:${width}px" `)}</div><div class="chart-caption">${escapeHtml(algorithmLabel(result.algorithm))}${result.time_quantum ? ` · time quantum ${fmt(result.time_quantum)}` : ""} · Times are in user-defined units</div>`;
}

async function loadProcesses() {
  state.processes = await api("/processes");
  renderProcesses();
}

function payloadFromForm() {
  return {
    pid: $("#pid").value.trim(),
    arrival_time: Number($("#arrival").value),
    burst_time: Number($("#burst").value),
    priority: $("#priority").value.trim() === "" ? null : Number($("#priority").value),
  };
}

function resetProcessForm() {
  $("#processForm").reset();
  $("#pid").disabled = false;
  $("#formTitle").textContent = "Add process";
  $("#saveProcess").textContent = "Add process";
  state.editingPid = null;
  if ($("#processDialog").open) $("#processDialog").close();
}

async function saveProcess(event) {
  event.preventDefault();
  const process = payloadFromForm();
  const editingPid = state.editingPid;
  await api(editingPid ? `/processes/${encodeURIComponent(editingPid)}` : "/processes", {
    method: editingPid ? "PUT" : "POST", body: JSON.stringify(process),
  });
  if ($("#processDialog").open) $("#processDialog").close();
  resetProcessForm();
  await refreshAfterProcessChange();
  toast(editingPid ? "Process updated." : "Process added.");
}

async function refreshAfterProcessChange() {
  await loadProcesses();
  state.lastSimulation = null;
  state.comparison = null;
  renderCalculationCenter(null);
  $("#cpuValue").innerHTML = "—<small>%</small>";
  $("#waitValue").innerHTML = "—<small>units</small>";
  $("#turnaroundValue").innerHTML = "—<small>units</small>";
  $("#responseValue").innerHTML = "—<small>units</small>";
  $("#throughput").innerHTML = "—<small>/unit</small>";
  $("#resultLabel").textContent = "Inputs changed; run a new simulation";
  $("#cpuNote").textContent = "Run a simulation to calculate";
  $("#waitNote").textContent = "Run a simulation to calculate";
  $("#turnaroundNote").textContent = "Run a simulation to calculate";
  $("#responseNote").textContent = "Run a simulation to calculate";
  $("#throughputNote").textContent = "Run a simulation to calculate";
  $("#resultTableBody").innerHTML = `<tr><td colspan="7" class="empty-cell">Run a simulation to calculate process results.</td></tr>`;
  renderGantt(null, "#dashboardGantt");
  $("#comparisonRows").innerHTML = `<div class="chart-empty">Compare algorithms to calculate analytics from the current process queue.</div>`;
  $("#comparisonStatus").textContent = "Process data has changed. Run comparison again to update results.";
  $("#comparisonTableBody").innerHTML = `<tr><td colspan="7" class="empty-cell">Comparison is outdated; run it again.</td></tr>`;
  $("#rankingList").innerHTML = `<div class="chart-empty">Comparison is outdated.</div>`;
  $("#insightList").innerHTML = `<div class="chart-empty">Comparison is outdated.</div>`;
  $("#comparisonGantts").innerHTML = `<div class="chart-empty">Comparison is outdated.</div>`;
}

async function simulate() {
  if (!state.processes.length) throw new Error("Add at least one process before simulating.");
  const algorithm = selectedAlgorithm();
  const time_quantum = algorithm === "rr" ? selectedQuantum() : null;
  if (algorithm === "rr" && !(time_quantum > 0)) throw new Error("Enter a time quantum greater than zero.");
  if (priorityAlgorithm(algorithm)) {
    const missing = state.processes.filter((process) => process.priority == null).map((process) => process.pid);
    if (missing.length) throw new Error(`Priority is required for: ${missing.join(", ")}.`);
  }
  const result = await api("/simulate", { method: "POST", body: JSON.stringify({ algorithm, time_quantum }) });
  state.lastSimulation = result;
  renderMetrics(result);
  renderGantt(result, "#dashboardGantt");
  renderCalculationCenter(result);
  $("#resultLabel").textContent = `${algorithmLabel(result.algorithm)} results`;
  renderResultTable(result);
  return result;
}

function renderResultTable(result) {
  const rows = result.processes.map((process) => `<tr><td class="pid">${escapeHtml(process.pid)}</td><td>${fmt(process.arrival_time)}</td><td>${fmt(process.burst_time)}</td><td>${fmt(process.completion_time)}</td><td>${fmt(process.turnaround_time)}</td><td>${fmt(process.waiting_time)}</td><td>${fmt(process.response_time)}</td></tr>`).join("");
  $("#resultTableBody").innerHTML = rows || `<tr><td colspan="7" class="empty-cell">No results available.</td></tr>`;
}

async function compareAlgorithms() {
  if (!state.processes.length) throw new Error("Add at least one process before comparing algorithms.");
  const missing = state.processes.filter((process) => process.priority == null).map((process) => process.pid);
  if (missing.length) throw new Error(`Priority is required for all-algorithm comparison. Add priority to: ${missing.join(", ")}.`);
  const quantum = Number($("#compareQuantum").value);
  if (!(quantum > 0)) throw new Error("Enter a Round Robin comparison quantum greater than zero.");
  state.comparison = await api("/compare", { method: "POST", body: JSON.stringify({ processes: state.processes, time_quantum: quantum }) });
  renderComparison();
  return state.comparison;
}

function renderComparison() {
  if (!state.comparison) return;
  const rows = state.comparison.results;
  const schedules = state.comparison.schedules;
  const metrics = [
    { key: "average_waiting_time", title: "Average waiting time", unit: "units", lower: true },
    { key: "average_turnaround_time", title: "Average turnaround time", unit: "units", lower: true },
    { key: "average_response_time", title: "Average response time", unit: "units", lower: true },
    { key: "cpu_utilization", title: "CPU utilization", unit: "%", lower: false },
    { key: "throughput", title: "Throughput", unit: "/unit", lower: false },
    { key: "idle_time", title: "Total idle time", unit: " units", lower: true },
  ];
  $("#comparisonStatus").textContent = `Current comparison · ${state.comparison.process_count} processes · Round Robin quantum ${fmt(state.comparison.time_quantum)} · calculated from this input snapshot.`;
  $("#comparisonTableBody").innerHTML = rows.map((row) => `<tr><td class="pid">${escapeHtml(algorithmLabel(row.algorithm))}</td><td>${fmt(row.average_waiting_time)}</td><td>${fmt(row.average_turnaround_time)}</td><td>${fmt(row.average_response_time)}</td><td>${fmt(row.cpu_utilization, 2)}%</td><td>${fmt(row.throughput, 4)}</td><td>${fmt(row.idle_time)}</td></tr>`).join("");
  $("#comparisonRows").innerHTML = metrics.map((metric) => {
    const best = metric.lower ? Math.min(...rows.map((row) => row[metric.key])) : Math.max(...rows.map((row) => row[metric.key]));
    const max = Math.max(...rows.map((row) => row[metric.key]), 0.0001);
    const tied = rows.filter((row) => Math.abs(row[metric.key] - best) < 1e-9);
    const bars = rows.map((row) => {
      const value = row[metric.key]; const width = Math.max(2, value / max * 100);
      return `<div class="comparison-row ${Math.abs(value - best) < 1e-9 ? "best" : ""}"><span class="comparison-name">${escapeHtml(algorithmLabel(row.algorithm))}${Math.abs(value - best) < 1e-9 ? '<span class="best-tag">BEST</span>' : ""}</span><span class="comparison-track"><i style="width:${width}%"></i></span><span class="comparison-value">${fmt(value)}${metric.unit}</span></div>`;
    }).join("");
    return `<section class="card metric-compare-card"><div class="card-head"><div><div class="card-title">${metric.title}</div><div class="card-sub">${metric.lower ? "Lower is better" : "Higher is better"}${tied.length > 1 ? ` · ${tied.length}-way tie` : ""}</div></div></div><div class="comparison-rows">${bars}</div></section>`;
  }).join("");
  const ranked = metrics.filter((metric) => metric.key !== "idle_time");
  const renderRank = (metric) => {
    const best = metric.lower ? Math.min(...rows.map((row) => row[metric.key])) : Math.max(...rows.map((row) => row[metric.key]));
    const tied = rows.filter((row) => Math.abs(row[metric.key] - best) < 1e-9);
    return `<div class="ranking-item"><b>${escapeHtml(metric.title)}</b><span>${tied.map((row) => escapeHtml(algorithmLabel(row.algorithm))).join(", ")}</span><small>${fmt(best)} ${metric.unit}${tied.length > 1 ? ` · tied ${tied.length} ways` : ""}</small></div>`;
  };
  $("#rankingList").innerHTML = `<section class="ranking-group"><h3>Lowest scores · better</h3>${ranked.filter((metric) => metric.lower).map(renderRank).join("")}</section><section class="ranking-group"><h3>Highest scores · better</h3>${ranked.filter((metric) => !metric.lower).map(renderRank).join("")}</section>`;
  $("#insightList").innerHTML = metrics.map((metric) => {
    const best = metric.lower ? Math.min(...rows.map((row) => row[metric.key])) : Math.max(...rows.map((row) => row[metric.key]));
    const worst = metric.lower ? Math.max(...rows.map((row) => row[metric.key])) : Math.min(...rows.map((row) => row[metric.key]));
    const tied = rows.filter((row) => Math.abs(row[metric.key] - best) < 1e-9);
    return `<article class="insight-item"><b>${escapeHtml(metric.title)}</b><span>${tied.map((row) => escapeHtml(algorithmLabel(row.algorithm))).join(", ")} ${tied.length > 1 ? "tie for" : "has"} the ${metric.lower ? "lowest" : "highest"} value (${fmt(best)}${metric.unit}); best-to-worst difference: ${fmt(Math.abs(worst - best))}${metric.unit}.</span></article>`;
  }).join("");
  $("#comparisonGantts").innerHTML = schedules.map((schedule) => `<details class="comparison-gantt-card"><summary>${escapeHtml(algorithmLabel(schedule.algorithm))}${schedule.algorithm === "rr" ? ` · quantum ${fmt(schedule.time_quantum)}` : ""}</summary><div class="comparison-gantt-body" id="compare-gantt-${schedule.algorithm}"></div></details>`).join("");
  schedules.forEach((schedule) => renderGantt(schedule, `#compare-gantt-${schedule.algorithm}`));
}

async function runWithFeedback() {
  setBusy(true);
  try {
    const result = await simulate();
    showView("dashboard");
    toast(`${algorithmLabel(result.algorithm)} schedule calculated from ${result.processes.length} processes.`);
  } catch (error) { toast(error.message, true); }
  finally { setBusy(false); }
}

async function compareWithFeedback() {
  setBusy(true);
  try { await compareAlgorithms(); toast("Comparison calculated from the current process queue."); }
  catch (error) { toast(error.message, true); }
  finally { setBusy(false); }
}

function editProcess(pid) {
  const process = state.processes.find((item) => item.pid === pid);
  if (!process) return;
  state.editingPid = pid;
  $("#pid").value = process.pid;
  $("#pid").disabled = true;
  $("#arrival").value = process.arrival_time;
  $("#burst").value = process.burst_time;
  $("#priority").value = process.priority;
  $("#formTitle").textContent = `Edit ${process.pid}`;
  $("#saveProcess").textContent = "Save changes";
  showView("processes");
  $("#processDialog").showModal();
  $("#pid").focus();
}

function openCreateProcess() {
  $("#processForm").reset();
  $("#pid").disabled = false;
  $("#formTitle").textContent = "Add process";
  $("#saveProcess").textContent = "Add process";
  state.editingPid = null;
  $("#processDialog").showModal();
  $("#pid").focus();
}

async function deleteProcess(pid) {
  if (!window.confirm(`Delete process ${pid}?`)) return;
  await api(`/processes/${encodeURIComponent(pid)}`, { method: "DELETE" });
  await refreshAfterProcessChange();
  toast(`${pid} deleted.`);
}

function bindEvents() {
  $("#enter").addEventListener("click", () => $("#splash").classList.add("hidden"));
  $$(".nav button").forEach((button) => button.addEventListener("click", () => showView(button.dataset.view, button)));
  $("#run").addEventListener("click", runWithFeedback);
  $("#compare").addEventListener("click", compareWithFeedback);
  $("#learningMode").addEventListener("change", (event) => document.body.classList.toggle("learning-on", event.target.checked));
  $("#runFromCalculations").addEventListener("click", async () => {
    setBusy(true);
    try {
      const result = await simulate();
      showView("calculations");
      toast(`${algorithmLabel(result.algorithm)} calculations refreshed from the Python backend.`);
    } catch (error) { toast(error.message, true); }
    finally { setBusy(false); }
  });
  $("#addProcessTop").addEventListener("click", openCreateProcess);
  $("#closeProcessDialog").addEventListener("click", () => { $("#processDialog").close(); resetProcessForm(); });
  $("#processForm").addEventListener("submit", async (event) => {
    setBusy(true);
    try { await saveProcess(event); } catch (error) { toast(error.message, true); }
    finally { setBusy(false); }
  });
  $("#cancelEdit").addEventListener("click", resetProcessForm);
  $("#processTableBody").addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    try {
      if (button.dataset.action === "edit") editProcess(button.dataset.pid);
      if (button.dataset.action === "delete") await deleteProcess(button.dataset.pid);
    } catch (error) { toast(error.message, true); }
  });
  $("#resetProcesses").addEventListener("click", async () => {
    const dataset = $("#sampleDataset").value;
    if (!window.confirm(`Load the ${dataset} sample dataset? This replaces the current process queue.`)) return;
    setBusy(true);
    try { state.processes = await api(`/processes/reset/${dataset}`, { method: "POST" }); resetProcessForm(); await refreshAfterProcessChange(); toast(`${dataset} sample dataset loaded.`); }
    catch (error) { toast(error.message, true); }
    finally { setBusy(false); }
  });
  $("#algorithm").addEventListener("change", (event) => {
    $("#quantumGroup").hidden = event.target.value !== "rr";
    $("#priorityNotice").hidden = !priorityAlgorithm(event.target.value);
    if (state.lastSimulation) runWithFeedback();
  });
  $("#priorityNotice").hidden = !priorityAlgorithm();
  $("#quantum").addEventListener("change", () => { if (selectedAlgorithm() === "rr" && state.lastSimulation) runWithFeedback(); });
  $("#compareQuantum").addEventListener("change", () => { if (state.comparison) compareWithFeedback(); });
  $("#compareQuantum").addEventListener("input", () => {
    if (!state.comparison) return;
    state.comparison = null;
    $("#comparisonStatus").textContent = "Comparison settings have changed. Run comparison again to update results.";
    $("#comparisonTableBody").innerHTML = `<tr><td colspan="7" class="empty-cell">Comparison is outdated; run it again.</td></tr>`;
    $("#comparisonRows").innerHTML = `<div class="chart-empty">Comparison is outdated.</div>`;
    $("#rankingList").innerHTML = `<div class="chart-empty">Comparison is outdated.</div>`;
    $("#insightList").innerHTML = `<div class="chart-empty">Comparison is outdated.</div>`;
    $("#comparisonGantts").innerHTML = `<div class="chart-empty">Comparison is outdated.</div>`;
  });
  $("#processForm").addEventListener("input", () => {
    if (!state.comparison || !$("#processDialog").open) return;
    state.comparison = null;
    $("#comparisonStatus").textContent = "Process form values changed. Run comparison again after saving to update results.";
    $("#comparisonTableBody").innerHTML = `<tr><td colspan="7" class="empty-cell">Comparison is outdated; save changes and run it again.</td></tr>`;
    $("#comparisonRows").innerHTML = `<div class="chart-empty">Comparison is outdated.</div>`;
    $("#rankingList").innerHTML = `<div class="chart-empty">Comparison is outdated.</div>`;
    $("#insightList").innerHTML = `<div class="chart-empty">Comparison is outdated.</div>`;
    $("#comparisonGantts").innerHTML = `<div class="chart-empty">Comparison is outdated.</div>`;
  });
  $("#expandGantts").addEventListener("click", () => $$("#comparisonGantts details").forEach((item) => { item.open = true; }));
  $("#collapseGantts").addEventListener("click", () => $$("#comparisonGantts details").forEach((item) => { item.open = false; }));
  $("#clearProcesses").addEventListener("click", async () => {
    if (!window.confirm("Clear all processes from the queue?")) return;
    setBusy(true);
    try { await api("/processes", { method: "DELETE" }); await refreshAfterProcessChange(); toast("All processes cleared."); }
    catch (error) { toast(error.message, true); }
    finally { setBusy(false); }
  });
  $("#resetDefault").addEventListener("click", async () => {
    setBusy(true);
    try { state.processes = await api("/processes/reset", { method: "POST" }); resetProcessForm(); await refreshAfterProcessChange(); toast("Default dataset restored."); }
    catch (error) { toast(error.message, true); }
    finally { setBusy(false); }
  });
  $("#comparisonRows").addEventListener("click", async (event) => {
    const button = event.target.closest("[data-run-algorithm]");
    if (!button) return;
    $("#algorithm").value = button.dataset.runAlgorithm;
    $("#quantumGroup").hidden = button.dataset.runAlgorithm !== "rr";
    $("#priorityNotice").hidden = !priorityAlgorithm(button.dataset.runAlgorithm);
    await runWithFeedback();
  });
  $("#viewAllProcesses").addEventListener("click", () => showView("processes"));
  $("#compareFromDashboard").addEventListener("click", async () => { showView("performance"); await compareWithFeedback(); });
  $("#addFromDashboard").addEventListener("click", () => { showView("processes"); openCreateProcess(); });
}

async function start() {
  bindEvents();
  if (PAGES_MODE) {
    document.body.classList.add("static-pages");
    $("#staticBackendNotice").hidden = false;
    $("#staticBackendNotice").innerHTML = `<b>Static GitHub Pages edition.</b> This site can display the NEXORA interface, but GitHub Pages cannot run its FastAPI backend. Process management, all six simulations, calculated metrics, Gantt charts, comparisons, and Calculation Center results need a separately hosted backend. No simulated data is being shown.`;
    $("#statusText").textContent = "BACKEND REQUIRED";
    $("#dashboardQueueCount").textContent = "Backend required to load processes";
    $("#processQueueCount").textContent = "Backend required to load processes";
    $("#resultLabel").textContent = "Connect a FastAPI backend to run a simulation";
    $("#resultTableBody").innerHTML = `<tr><td colspan="7" class="empty-cell">Process results require the FastAPI backend.</td></tr>`;
    $("#comparisonStatus").textContent = "Comparison results require the FastAPI backend.";
    $("#comparisonTableBody").innerHTML = `<tr><td colspan="7" class="empty-cell">No comparison was calculated.</td></tr>`;
    $("#rankingList").innerHTML = `<div class="chart-empty">Rankings require backend-computed results.</div>`;
    $("#insightList").innerHTML = `<div class="chart-empty">Insights require backend-computed results.</div>`;
    $("#comparisonGantts").innerHTML = `<div class="chart-empty">Schedules require backend-computed results.</div>`;
    $("#comparisonRows").innerHTML = `<div class="chart-empty">Charts require backend-computed results.</div>`;
    $("#dashboardGantt").innerHTML = `<div class="chart-empty">A real Gantt chart requires a backend simulation.</div>`;
    $("#calculationEmpty").querySelector("h2").textContent = "Backend required for calculations";
    $("#calculationEmpty").querySelector("p").textContent = "GitHub Pages serves the existing interface only. Scheduling and calculation results require the FastAPI backend.";
    $$(".view button, .view input, .view select, #processDialog input, #processDialog button").forEach((control) => { control.disabled = true; });
    return;
  }
  try {
    await loadProcesses();
    if (state.processes.length) {
      await simulate();
      await compareAlgorithms();
    } else renderCalculationCenter(null);
  } catch (error) { toast(`Backend connection error: ${error.message}`, true); }
}

start();
