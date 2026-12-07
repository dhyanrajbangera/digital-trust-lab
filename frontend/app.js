"use strict";

const STORAGE_KEY = "digital-trust-lab:v2";
const MAX_MESSAGE_LENGTH = 5000;
let mediaMaxBytes = 15 * 1024 * 1024;

const controlItems = [
  { id: "mfa", title: "Protect email and administrator accounts with MFA", detail: "Require a second factor for email, finance, cloud, and administrator access. Prefer passkeys or an authenticator app.", tag: "IDENTITY" },
  { id: "backups", title: "Keep a tested, separate backup", detail: "Maintain a backup that ransomware cannot easily change. Restore a sample file to confirm the process works.", tag: "RECOVERY" },
  { id: "updates", title: "Turn on automatic security updates", detail: "Prioritize operating systems, browsers, business apps, routers, and any device used for work.", tag: "DEVICES" },
  { id: "access", title: "Review who has access to business data", detail: "Remove access when roles change. Use individual accounts and the minimum access each person needs.", tag: "ACCESS" },
  { id: "passwords", title: "Use a password manager and unique passwords", detail: "Never reuse passwords for email or finance. Share team credentials through managed access, not chat.", tag: "IDENTITY" },
  { id: "phishing", title: "Agree how staff verify unusual requests", detail: "Confirm payment changes and urgent requests through a known number or a second trusted channel.", tag: "PEOPLE" },
  { id: "devices", title: "Secure phones and laptops", detail: "Use screen locks and remote-wipe capability where supported. Keep operating systems up to date.", tag: "DEVICES" },
  { id: "encryption", title: "Encrypt business devices and sensitive files", detail: "Enable full-disk encryption and use approved encrypted storage when sharing sensitive business data.", tag: "DATA" },
  { id: "response", title: "Write down the first steps for an incident", detail: "Keep contacts for your bank, IT support, insurer, and incident response resources available offline.", tag: "RECOVERY" },
];

const auditDimensions = [
  { id: "purpose", title: "Purpose and scope", description: "Is the intended use specific, necessary, and understood by the people affected?", mitigation: "Document the intended use, affected groups, decision boundaries, and uses that are out of scope." },
  { id: "privacy", title: "Privacy and data minimization", description: "What personal data enters or leaves the system? Is collection limited and retention defined?", mitigation: "Map data flows, minimize inputs, define retention and deletion, and document access safeguards." },
  { id: "leakage", title: "Data leakage and confidentiality", description: "Could prompts, outputs, logs, or retrieval expose confidential or personal information?", mitigation: "Test for memorization and prompt leakage; redact sensitive data and restrict retrieval and output access." },
  { id: "fairness", title: "Bias and fairness", description: "How has performance been evaluated across relevant users, languages, and contexts?", mitigation: "Define meaningful subgroups, test representative cases, investigate disparities, and document limitations." },
  { id: "transparency", title: "Transparency and contestability", description: "Can people tell when AI is involved and understand limitations and appeal paths?", mitigation: "Give clear notice, explain appropriate limitations, and provide a human contact or appeal route." },
  { id: "reliability", title: "Reliability and failure handling", description: "How does the system fail, and what happens when output is uncertain, incomplete, or wrong?", mitigation: "Evaluate against realistic cases, define abstention thresholds, monitor failures, and retain a rollback plan." },
  { id: "security", title: "Security and misuse", description: "How could the system be manipulated, misused, or exposed to unauthorized access?", mitigation: "Threat-model the system, test prompt injection and abuse paths, restrict access, and monitor misuse." },
  { id: "oversight", title: "Human oversight and accountability", description: "Who can intervene, override, pause, or escalate a consequential output?", mitigation: "Assign a named accountable role, set review checkpoints, and make overrides and escalation practical." },
];

const severityOptions = [
  ["unassessed", "Not assessed"],
  ["no_finding", "No finding recorded"],
  ["low", "Low concern"],
  ["medium", "Medium concern"],
  ["high", "High concern"],
  ["critical", "Critical concern"],
];

const categoryLabels = { low: "Low", medium: "Medium", high: "High", critical: "Critical" };
const scenarioLabels = { payment: "Payment request reviewed", identity: "Identity concern reviewed", account: "Account request reviewed", message: "Message reviewed" };
const viewTitles = { overview: "Overview", triage: "Fraud intelligence", media: "Media intelligence", protection: "SMB security", assurance: "AI safety auditor" };

function emptyState() {
  return {
    controls: {},
    audit: { systemName: "", systemOwner: "", notes: {}, findings: {} },
    analytics: {
      totalAnalyses: 0,
      elevatedFraud: 0,
      fraudDistribution: { low: 0, medium: 0, high: 0, critical: 0 },
      fraudTrend: [],
    },
    activity: [],
  };
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readState() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!stored || typeof stored !== "object") return emptyState();
    const initial = emptyState();
    const analytics = isRecord(stored.analytics) ? stored.analytics : {};
    const audit = isRecord(stored.audit) ? stored.audit : {};
    const sourceDistribution = isRecord(analytics.fraudDistribution) ? analytics.fraudDistribution : {};
    const safeCount = (value) => Number.isSafeInteger(value) && value >= 0 ? value : 0;
    const safeDistribution = Object.fromEntries(Object.keys(initial.analytics.fraudDistribution).map((risk) => [risk, safeCount(sourceDistribution[risk])]));
    const safeTrend = Array.isArray(analytics.fraudTrend) ? analytics.fraudTrend.filter((item) => isRecord(item) && Object.hasOwn(categoryLabels, item.risk) && Number.isFinite(item.score) && typeof item.at === "string").slice(-30) : [];
    const safeActivity = Array.isArray(stored.activity) ? stored.activity.filter((item) => isRecord(item) && typeof item.summary === "string" && typeof item.at === "string" && ["fraud", "media", "audit", "smb"].includes(item.type)).slice(0, 20) : [];
    return {
      controls: isRecord(stored.controls) ? stored.controls : {},
      audit: {
        ...initial.audit,
        systemName: typeof audit.systemName === "string" ? audit.systemName.slice(0, 100) : "",
        systemOwner: typeof audit.systemOwner === "string" ? audit.systemOwner.slice(0, 80) : "",
        notes: isRecord(audit.notes) ? audit.notes : {},
        findings: isRecord(audit.findings) ? audit.findings : {},
      },
      analytics: {
        ...initial.analytics,
        totalAnalyses: safeCount(analytics.totalAnalyses),
        elevatedFraud: safeCount(analytics.elevatedFraud),
        fraudDistribution: safeDistribution,
        fraudTrend: safeTrend,
      },
      activity: safeActivity,
    };
  } catch {
    return emptyState();
  }
}

let appState = readState();
let toastTimer;
let storageWarningShown = false;

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    storageWarningShown = false;
    return true;
  } catch {
    if (!storageWarningShown) {
      showToast("Browser storage is unavailable. This device may not retain progress.");
      storageWarningShown = true;
    }
    return false;
  }
}

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2800);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(path, { cache: "no-store", ...options });
  } catch {
    throw new Error("The local analysis service is unavailable. Start the app with python run.py and try again.");
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : "The request could not be completed.");
  return body;
}

function addActivity(type, summary, risk = null, score = null) {
  const at = new Date().toISOString();
  appState.activity.unshift({ type, summary, risk, at });
  appState.activity = appState.activity.slice(0, 20);
  if (type === "fraud" || type === "media") {
    appState.analytics.totalAnalyses += 1;
  }
  if (type === "fraud" && categoryLabels[risk]) {
    appState.analytics.fraudDistribution[risk] += 1;
    if (risk === "high" || risk === "critical") appState.analytics.elevatedFraud += 1;
    appState.analytics.fraudTrend.push({ risk, score, at });
    appState.analytics.fraudTrend = appState.analytics.fraudTrend.slice(-30);
  }
  saveState();
  renderDashboard();
}

function showView(name) {
  if (!Object.hasOwn(viewTitles, name)) name = "overview";
  document.querySelectorAll(".view").forEach((view) => {
    const active = view.id === `view-${name}`;
    view.classList.toggle("is-visible", active);
    view.hidden = !active;
  });
  document.querySelectorAll(".nav-item").forEach((item) => {
    const active = item.dataset.view === name;
    item.classList.toggle("is-active", active);
    if (active) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
  document.getElementById("crumbCurrent").textContent = viewTitles[name];
  document.getElementById("sidebar").classList.remove("mobile-open");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-view], [data-view-link], [data-go]").forEach((control) => {
  control.addEventListener("click", (event) => {
    event.preventDefault();
    showView(control.dataset.view || control.dataset.viewLink || control.dataset.go);
  });
});

document.getElementById("mobileMenu").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("mobile-open");
});
document.querySelector(".help-button").addEventListener("click", () => {
  showToast("Digital Trust Lab is a local prototype. Fraud checks are rules, and forensic media models are not configured.");
});

function renderDashboard() {
  const { analytics } = appState;
  document.getElementById("metricAnalyses").textContent = String(analytics.totalAnalyses || 0);
  document.getElementById("metricElevated").textContent = String(analytics.elevatedFraud || 0);
  const checkedControls = controlItems.filter((item) => appState.controls[item.id] === true).length;
  const baselinePercent = Math.round((checkedControls / controlItems.length) * 100);
  document.getElementById("metricBaseline").innerHTML = `${baselinePercent}<small>%</small>`;
  const findings = appState.audit.findings && typeof appState.audit.findings === "object" ? appState.audit.findings : {};
  const assessed = auditDimensions.filter((item) => findings[item.id] && findings[item.id] !== "unassessed").length;
  document.getElementById("metricAudit").innerHTML = `${Math.round((assessed / auditDimensions.length) * 100)}<small>%</small>`;
  document.getElementById("baselineSummary").textContent = `${checkedControls} of ${controlItems.length} controls reviewed`;
  const notesCount = Object.values(appState.audit.notes || {}).filter((note) => typeof note === "string" && note.trim()).length;
  document.getElementById("auditSummary").textContent = assessed || notesCount ? `${assessed} of ${auditDimensions.length} dimensions assessed` : "No review started";
  renderRiskDistribution();
  renderRiskTrend();
  renderActivity();
}

function renderRiskDistribution() {
  const host = document.getElementById("fraudDistribution");
  const distribution = appState.analytics.fraudDistribution;
  const values = Object.values(distribution);
  const max = Math.max(...values, 0);
  host.innerHTML = ["low", "medium", "high", "critical"].map((risk) => {
    const count = distribution[risk] || 0;
    const width = max === 0 ? 0 : Math.round((count / max) * 100);
    return `<div class="distribution-row"><span>${categoryLabels[risk]}</span><span class="bar-track"><span class="bar-fill bar-${risk}" style="width:${width}%"></span></span><span class="distribution-count">${count}</span></div>`;
  }).join("");
}

function renderRiskTrend() {
  const host = document.getElementById("riskTrend");
  const trend = appState.analytics.fraudTrend.slice(-7);
  if (!trend.length) {
    host.innerHTML = `<div class="chart-empty">No fraud reviews yet. Results will appear here after an analysis.</div>`;
    return;
  }
  host.innerHTML = trend.map((item) => {
    const score = Number.isFinite(item.score) ? Math.max(0, Math.min(100, item.score)) : 0;
    const height = Math.max(5, Math.round((score / 100) * 38));
    const date = new Date(item.at);
    const label = Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en", { day: "2-digit", month: "short" }).format(date);
    return `<div class="trend-bar-wrap" title="${categoryLabels[item.risk] || "Review"}: ${score}/100"><span class="trend-bar ${escapeHtml(item.risk)}" style="height:${height}px"></span><span class="trend-date">${escapeHtml(label)}</span></div>`;
  }).join("");
}

function renderActivity() {
  const host = document.getElementById("activityFeed");
  if (!appState.activity.length) {
    host.innerHTML = `<div class="activity-empty"><svg class="icon"><use href="#i-clock"/></svg><strong>No activity recorded yet</strong><span>Completed local reviews will appear here.</span></div>`;
    return;
  }
  host.innerHTML = appState.activity.slice(0, 5).map((item) => {
    const date = new Date(item.at);
    const time = Number.isNaN(date.getTime()) ? "Time unavailable" : new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "short" }).format(date);
    const risk = categoryLabels[item.risk] ? `<span class="activity-risk ${escapeHtml(item.risk)}">${categoryLabels[item.risk].toUpperCase()}</span>` : "";
    const icon = item.type === "fraud" ? "i-scan" : item.type === "media" ? "i-media" : item.type === "audit" ? "i-spark" : "i-shield";
    return `<div class="activity-item"><span class="activity-marker"><svg class="icon"><use href="#${icon}"/></svg></span><div class="activity-copy"><strong>${escapeHtml(item.summary)}</strong><small>${escapeHtml(time)}</small></div>${risk}</div>`;
  }).join("");
}

async function checkServiceStatus() {
  const status = document.getElementById("systemStatus");
  try {
    const [health, config] = await Promise.all([apiRequest("/api/health"), apiRequest("/api/config")]);
    mediaMaxBytes = Number(config.max_upload_bytes) || mediaMaxBytes;
    document.querySelector("#mediaForm .upload-zone small").textContent = `JPEG, PNG, GIF, WebP, MP4, MOV, or WebM · ${config.max_upload_mb} MB max`;
    status.className = "status-chip status-online";
    status.innerHTML = `<span></span> ${health.status === "ok" ? "LOCAL API ONLINE" : "API STATUS UNKNOWN"}`;
  } catch {
    status.className = "status-chip status-offline";
    status.innerHTML = `<span></span> LOCAL API OFFLINE`;
  }
}

const caseNotes = document.getElementById("caseNotes");
const targetUrl = document.getElementById("targetUrl");
caseNotes.addEventListener("input", () => {
  document.getElementById("charCount").textContent = `${caseNotes.value.length} / ${MAX_MESSAGE_LENGTH}`;
});
document.getElementById("loadSample").addEventListener("click", () => {
  caseNotes.value = "I'm in a meeting and can't talk. Please buy six gift cards and send me the codes right away. Keep this confidential — I will explain later.";
  targetUrl.value = "";
  document.getElementById("caseType").value = "payment";
  caseNotes.dispatchEvent(new Event("input", { bubbles: true }));
  caseNotes.focus();
});

function renderFraudResult(result, scenario) {
  const category = categoryLabels[result.risk_category] ? result.risk_category : "low";
  document.getElementById("riskScore").textContent = `${result.risk_score}`;
  const level = document.getElementById("riskLevel");
  level.textContent = categoryLabels[category].toUpperCase();
  level.className = `risk-pill ${category === "critical" || category === "high" ? "high" : category === "low" ? "low" : ""}`;
  const title = category === "critical" ? "Critical combination of review signals" : category === "high" ? "Multiple signals deserve escalation" : category === "medium" ? "Pause and verify this request" : "No strong configured signal matched";
  document.getElementById("resultTitle").textContent = scenario === "identity" ? "Identity concern · text signals only" : title;
  document.getElementById("resultSummary").textContent = `Rule-based score: ${result.risk_score}/100. This is a transparent sum of configured indicator weights, not a probability. ${result.indicator_count} indicator${result.indicator_count === 1 ? "" : "s"} matched. ${result.limitations}`;
  const found = result.indicators.length ? result.indicators.map((indicator) => `<div class="indicator"><span class="indicator-mark">+${indicator.points}</span><div><strong>${escapeHtml(indicator.title)}</strong><small>${escapeHtml(indicator.detail)}</small></div></div>`) : [`<div class="indicator"><span class="indicator-mark clear">✓</span><div><strong>No configured indicators matched</strong><small>This result does not establish that the request or URL is safe.</small></div></div>`];
  if (scenario === "identity") found.push(`<div class="indicator"><span class="indicator-mark">!</span><div><strong>No identity or media analysis</strong><small>Use a previously known channel and your agreed challenge process.</small></div></div>`);
  document.getElementById("resultIndicators").innerHTML = found.join("");
  document.getElementById("resultNext").textContent = result.recommendation;
  document.getElementById("triageResult").hidden = false;
  document.getElementById("triageResult").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

document.getElementById("triageForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = caseNotes.value.trim();
  const url = targetUrl.value.trim();
  const scenario = document.getElementById("caseType").value;
  const error = document.getElementById("fraudError");
  const button = event.currentTarget.querySelector("button[type=submit]");
  error.hidden = true;
  if (!text && !url) {
    error.textContent = "Enter message text or a URL to review.";
    error.hidden = false;
    return;
  }
  if (text.length > MAX_MESSAGE_LENGTH) {
    error.textContent = `Message text must be ${MAX_MESSAGE_LENGTH} characters or fewer.`;
    error.hidden = false;
    return;
  }
  button.disabled = true;
  button.dataset.originalText = button.textContent;
  button.innerHTML = "Reviewing locally…";
  try {
    const result = await apiRequest("/api/fraud/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, url: url || null, scenario }),
    });
    renderFraudResult(result, scenario);
    addActivity("fraud", scenarioLabels[scenario] || "Fraud review completed", result.risk_category, result.risk_score);
  } catch (requestError) {
    error.textContent = requestError.message;
    error.hidden = false;
  } finally {
    button.disabled = false;
    button.innerHTML = `Review signals <svg class="icon"><use href="#i-arrow"/></svg>`;
  }
});

/* Media intake: local file selection, bounded local API request, metadata only. */
const mediaInput = document.getElementById("mediaFile");
const allowedExtensions = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp", ".mp4", ".m4v", ".mov", ".webm"]);
mediaInput.addEventListener("change", () => {
  const file = mediaInput.files && mediaInput.files[0];
  const error = document.getElementById("mediaError");
  const selected = document.getElementById("selectedFile");
  const submit = document.getElementById("inspectMedia");
  error.hidden = true;
  selected.hidden = true;
  submit.disabled = true;
  if (!file) return;
  const lastDot = file.name.lastIndexOf(".");
  const extension = lastDot >= 0 ? file.name.slice(lastDot).toLowerCase() : "";
  if (!allowedExtensions.has(extension)) {
    error.textContent = "Choose a supported image or video file type.";
    error.hidden = false;
    mediaInput.value = "";
    return;
  }
  if (file.size > mediaMaxBytes) {
    error.textContent = `The selected file exceeds the ${formatBytes(mediaMaxBytes)} size limit.`;
    error.hidden = false;
    mediaInput.value = "";
    return;
  }
  if (file.size === 0) {
    error.textContent = "The selected file is empty.";
    error.hidden = false;
    mediaInput.value = "";
    return;
  }
  selected.textContent = `${file.name} · ${formatBytes(file.size)} · ${file.type || "content type will be checked by signature"}`;
  selected.hidden = false;
  submit.disabled = false;
});

function renderMediaResult(response) {
  const metadata = response.metadata;
  const dimensions = metadata.width && metadata.height ? `${metadata.width} × ${metadata.height}` : "Not available";
  const items = [
    ["FILE NAME", metadata.filename], ["DETECTED TYPE", metadata.media_type], ["FILE SIZE", formatBytes(metadata.size_bytes)],
    ["CONTAINER", metadata.container], ["DIMENSIONS", dimensions], ["DURATION", metadata.duration_seconds == null ? "Not extracted" : `${metadata.duration_seconds} seconds`],
  ];
  document.getElementById("mediaMetadata").innerHTML = items.map(([label, value]) => `<div class="media-metadata-item"><small>${label}</small><strong>${escapeHtml(value)}</strong></div>`).join("");
  const analysis = response.forensic_analysis;
  const status = document.getElementById("mediaProviderStatus");
  const copy = document.getElementById("mediaProviderCopy");
  if (analysis && analysis.status === "available" && analysis.provider && Number.isFinite(analysis.confidence)) {
    status.textContent = `Model result · ${analysis.provider}`;
    copy.textContent = `${analysis.explanation} Confidence: ${(analysis.confidence * 100).toFixed(1)}%. Interpret with the model’s validation limits.`;
  } else {
    status.textContent = "Metadata inspection only";
    copy.textContent = "No image or video forensic model is configured. The system will not invent a confidence score.";
  }
  document.getElementById("mediaResultMessage").textContent = `${metadata.metadata_note} ${analysis?.explanation || "No forensic media model is configured. Authenticity was not assessed."}`;
  document.getElementById("mediaResult").hidden = false;
  document.getElementById("mediaResult").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

document.getElementById("mediaForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const file = mediaInput.files && mediaInput.files[0];
  const error = document.getElementById("mediaError");
  const button = document.getElementById("inspectMedia");
  error.hidden = true;
  if (!file) {
    error.textContent = "Choose a supported file first.";
    error.hidden = false;
    return;
  }
  if (file.size > mediaMaxBytes) {
    error.textContent = `The selected file exceeds the ${formatBytes(mediaMaxBytes)} size limit.`;
    error.hidden = false;
    return;
  }
  button.disabled = true;
  button.textContent = "Inspecting locally…";
  try {
    const response = await apiRequest("/api/media/inspect", {
      method: "POST",
      headers: {
        "Content-Type": "application/octet-stream",
        "X-File-Name": encodeURIComponent(file.name),
        "X-Declared-Content-Type": file.type || "application/octet-stream",
      },
      body: file,
    });
    renderMediaResult(response);
    addActivity("media", "Media metadata inspected");
  } catch (requestError) {
    error.textContent = requestError.message;
    error.hidden = false;
  } finally {
    button.disabled = false;
    button.innerHTML = `Inspect file <svg class="icon"><use href="#i-arrow"/></svg>`;
  }
});

/* Small-business baseline and self-reported export. */
function renderControls() {
  const host = document.getElementById("controlList");
  host.innerHTML = controlItems.map((item) => {
    const checked = appState.controls[item.id] === true;
    return `<div class="control-row${checked ? " is-done" : ""}"><button class="control-check" type="button" data-control="${item.id}" aria-pressed="${checked}" aria-label="${checked ? "Unmark reviewed" : "Mark reviewed"}: ${escapeHtml(item.title)}"><svg class="icon"><use href="#i-check"/></svg></button><div class="control-main"><strong>${escapeHtml(item.title)}</strong><p>${escapeHtml(item.detail)}</p></div><span class="control-category">${item.tag}</span></div>`;
  }).join("");
  host.querySelectorAll("[data-control]").forEach((button) => button.addEventListener("click", () => {
    const id = button.dataset.control;
    appState.controls[id] = appState.controls[id] !== true;
    saveState();
    renderControls();
    addActivity("smb", "SMB security baseline updated");
  }));
  updateBaseline();
}

function updateBaseline() {
  const count = controlItems.filter((item) => appState.controls[item.id] === true).length;
  const percent = Math.round((count / controlItems.length) * 100);
  document.getElementById("baselinePercent").textContent = `${percent}%`;
  document.getElementById("baselineCount").innerHTML = `${count}<span> / ${controlItems.length}</span>`;
  document.getElementById("baselineTitle").textContent = count === 0 ? "Start with the essentials." : count === controlItems.length ? "All controls reviewed." : "Good progress. Keep going.";
  document.getElementById("baselineCopy").textContent = count === 0 ? "Mark a control only after you have confirmed it is in place. This self-reported score is a checklist summary, not a security audit." : `${count} of ${controlItems.length} controls marked as reviewed. Unchecked controls are prompts for follow-up, not proof of a security failure.`;
  const next = controlItems.find((item) => appState.controls[item.id] !== true);
  document.getElementById("recommendationText").textContent = next ? `${next.title}. ${next.detail}` : "All checklist items are marked. Schedule a periodic review and test recovery steps with your team.";
  renderDashboard();
}

function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

function downloadBaseline() {
  const completed = controlItems.filter((item) => appState.controls[item.id] === true);
  const open = controlItems.filter((item) => appState.controls[item.id] !== true);
  downloadJson("digital-trust-smb-assessment.json", {
    product: "Digital Trust Lab",
    reportType: "self-reported-small-business-security-baseline",
    generatedAt: new Date().toISOString(),
    score: { reviewed: completed.length, total: controlItems.length, percent: Math.round((completed.length / controlItems.length) * 100), interpretation: "Checklist completion only; not a security audit or certification." },
    reviewedControls: completed.map(({ id, title, tag }) => ({ id, title, area: tag })),
    followUpPrompts: open.map((item, index) => ({ priority: index + 1, id: item.id, area: item.tag, prompt: item.title, recommendation: item.detail })),
  });
  showToast("Self-reported assessment downloaded to this device.");
}

document.getElementById("baselineReport").addEventListener("click", downloadBaseline);
document.getElementById("resetBaseline").addEventListener("click", () => {
  if (!window.confirm("Reset all SMB checklist progress saved in this browser?")) return;
  appState.controls = {};
  saveState();
  renderControls();
  addActivity("smb", "SMB security checklist reset");
  showToast("Security checklist reset.");
});

/* Human-authored AI system assessment with explicit severity and mitigation fields. */
function renderAudit() {
  const nameInput = document.getElementById("systemName");
  const ownerInput = document.getElementById("systemOwner");
  if (document.activeElement !== nameInput) nameInput.value = typeof appState.audit.systemName === "string" ? appState.audit.systemName : "";
  if (document.activeElement !== ownerInput) ownerInput.value = typeof appState.audit.systemOwner === "string" ? appState.audit.systemOwner : "";
  const host = document.getElementById("auditGrid");
  host.innerHTML = auditDimensions.map((item, index) => {
    const status = severityOptions.some(([value]) => value === appState.audit.findings[item.id]) ? appState.audit.findings[item.id] : "unassessed";
    const note = typeof appState.audit.notes[item.id] === "string" ? appState.audit.notes[item.id] : "";
    const reviewed = status !== "unassessed";
    const options = severityOptions.map(([value, label]) => `<option value="${value}"${status === value ? " selected" : ""}>${label}</option>`).join("");
    return `<article class="audit-card${reviewed ? " is-reviewed" : ""}"><div class="audit-card-head"><div class="audit-card-title"><span class="audit-number">${String(index + 1).padStart(2, "0")}</span><h3>${escapeHtml(item.title)}</h3></div><label class="severity-label" for="finding-${item.id}">ASSESSMENT</label></div><p>${escapeHtml(item.description)}</p><select class="severity-select" id="finding-${item.id}" data-audit-finding="${item.id}" aria-label="Finding severity for ${escapeHtml(item.title)}">${options}</select><div class="mitigation"><strong>MITIGATION PROMPT</strong><p>${escapeHtml(item.mitigation)}</p></div><textarea data-audit-note="${item.id}" maxlength="800" aria-label="Evidence and notes for ${escapeHtml(item.title)}" placeholder="Evidence, open questions, owner, or follow-up…">${escapeHtml(note)}</textarea></article>`;
  }).join("");
  host.querySelectorAll("[data-audit-finding]").forEach((select) => select.addEventListener("change", () => {
    appState.audit.findings[select.dataset.auditFinding] = select.value;
    saveState();
    updateAuditSummary();
    addActivity("audit", "AI assurance finding updated");
  }));
  host.querySelectorAll("[data-audit-note]").forEach((textarea) => textarea.addEventListener("input", () => {
    appState.audit.notes[textarea.dataset.auditNote] = textarea.value;
    saveState();
    updateAuditSummary();
  }));
  updateAuditSummary();
}

function updateAuditSummary() {
  const assessed = auditDimensions.filter((item) => appState.audit.findings[item.id] && appState.audit.findings[item.id] !== "unassessed").length;
  document.getElementById("auditProgress").textContent = `${assessed} / ${auditDimensions.length} assessed`;
  renderDashboard();
}

function downloadAudit() {
  const payload = {
    product: "Digital Trust Lab",
    formatVersion: 2,
    reportType: "human-led-preliminary-ai-system-review",
    exportedAt: new Date().toISOString(),
    system: { name: appState.audit.systemName.trim(), owner: appState.audit.systemOwner.trim() },
    interpretation: "A preliminary review record, not a certification, model evaluation, legal compliance mapping, or approval.",
    reviewDimensions: auditDimensions.map((item) => {
      const status = appState.audit.findings[item.id] || "unassessed";
      return {
        id: item.id,
        dimension: item.title,
        assessmentStatus: status,
        severity: ["low", "medium", "high", "critical"].includes(status) ? status : null,
        evidenceAndNotes: typeof appState.audit.notes[item.id] === "string" ? appState.audit.notes[item.id].trim() : "",
        mitigationRecommendation: item.mitigation,
      };
    }),
  };
  downloadJson("digital-trust-ai-safety-review.json", payload);
  showToast("AI review report downloaded to this device.");
}

function persistAuditMeta(field, value) {
  appState.audit[field] = value;
  saveState();
}
document.getElementById("systemName").addEventListener("input", (event) => persistAuditMeta("systemName", event.target.value));
document.getElementById("systemOwner").addEventListener("input", (event) => persistAuditMeta("systemOwner", event.target.value));
document.getElementById("exportAudit").addEventListener("click", downloadAudit);
document.getElementById("exportAuditBottom").addEventListener("click", downloadAudit);

/* Initial state and live local service indicator. */
const localDate = document.getElementById("currentDate");
if (localDate) localDate.textContent = new Intl.DateTimeFormat("en", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(new Date()).toUpperCase();
renderControls();
renderAudit();
renderDashboard();
checkServiceStatus();
