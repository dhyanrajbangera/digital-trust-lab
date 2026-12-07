"use strict";

const STORAGE_KEY = "digital-trust-lab:v1";
const controlItems = [
  { id: "mfa", title: "Protect email and administrator accounts with MFA", detail: "Require a second factor for email, finance, cloud, and admin access. Prefer passkeys or an authenticator app.", tag: "IDENTITY" },
  { id: "backups", title: "Keep a tested, separate backup", detail: "Maintain a backup that ransomware cannot easily change. Restore a sample file to confirm the process works.", tag: "RECOVERY" },
  { id: "updates", title: "Turn on automatic security updates", detail: "Prioritize operating systems, browsers, business apps, routers, and any device used for work.", tag: "DEVICES" },
  { id: "access", title: "Review who has access to business data", detail: "Remove access when roles change. Use individual accounts and the minimum access each person needs.", tag: "ACCESS" },
  { id: "passwords", title: "Use a password manager and unique passwords", detail: "Never reuse passwords for email or finance. Share team credentials through managed access, not chat.", tag: "IDENTITY" },
  { id: "phishing", title: "Agree how staff verify unusual requests", detail: "Confirm payment changes and urgent requests through a known number or a second trusted channel.", tag: "PEOPLE" },
  { id: "devices", title: "Secure phones and laptops", detail: "Use screen locks, device encryption, and remote-wipe capability where your platform supports it.", tag: "DEVICES" },
  { id: "response", title: "Write down the first steps for an incident", detail: "Keep contacts for your bank, IT support, insurer, and local incident response resources available offline.", tag: "RECOVERY" },
];

const auditDimensions = [
  { id: "purpose", title: "Purpose and scope", description: "Is the intended use specific, necessary, and understood by the people affected?" },
  { id: "data", title: "Data and privacy", description: "What data enters and leaves the system? Is collection limited, protected, and retained appropriately?" },
  { id: "performance", title: "Quality and fairness", description: "How has performance been evaluated across relevant users, contexts, and edge cases?" },
  { id: "transparency", title: "Transparency", description: "Can people tell when AI is involved and understand its limitations and appeal paths?" },
  { id: "oversight", title: "Human oversight", description: "Who can intervene, override, pause, or escalate a consequential output?" },
  { id: "misuse", title: "Security and misuse", description: "How could the system be misused, manipulated, or exposed? What safeguards and monitoring exist?" },
];

function readState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

let appState = readState();
const localDate = document.getElementById("currentDate");
if (localDate) {
  localDate.textContent = new Intl.DateTimeFormat("en", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(new Date()).toUpperCase();
}
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    return true;
  } catch {
    showToast("Browser storage is unavailable. Your changes may not persist.");
    return false;
  }
}

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("is-visible"), 2800);
}

function showView(name) {
  const views = ["overview", "triage", "protection", "assurance"];
  if (!views.includes(name)) name = "overview";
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
  const title = { overview: "Overview", triage: "Fraud triage", protection: "SMB protection", assurance: "AI assurance" }[name];
  document.getElementById("crumbCurrent").textContent = title;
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
  showToast("Digital Trust Lab is a local-only prototype. It does not authenticate people or detect synthetic media.");
});

const caseNotes = document.getElementById("caseNotes");
caseNotes.addEventListener("input", () => {
  document.getElementById("charCount").textContent = `${caseNotes.value.length} / 3000`;
});
document.getElementById("loadSample").addEventListener("click", () => {
  caseNotes.value = "I'm in a meeting and can't talk. Please buy six gift cards and send me the codes right away. Keep this confidential — I will explain later.";
  document.getElementById("caseType").value = "payment";
  caseNotes.dispatchEvent(new Event("input", { bubbles: true }));
  caseNotes.focus();
});

const cueRules = [
  { id: "urgency", title: "Urgency or pressure", detail: "A deadline or pressure to act immediately", pattern: /\b(urgent|immediately|right away|asap|today|within (?:the )?hour|act now|last chance|before (?:the )?close)\b/i },
  { id: "secrecy", title: "Request for secrecy", detail: "An instruction to keep the request private", pattern: /\b(keep (?:this|it) (?:confidential|secret|between us)|don't tell|do not tell|keep quiet|no one else|discreet)\b/i },
  { id: "payment", title: "Unusual payment method", detail: "Gift cards, crypto, wire, or a payment route worth verifying", pattern: /\b(gift cards?|crypto(?:currency)?|bitcoin|wire transfer|western union|moneygram|payment app|send (?:me )?(?:the )?codes?|buy.{0,28}cards?)\b/i },
  { id: "credentials", title: "Credential or verification request", detail: "A request for passwords, codes, or account access", pattern: /\b(password|passcode|one[- ]time code|verification code|2fa code|mfa code|authenticator code|login details|credentials|recovery code)\b/i },
  { id: "channel", title: "Move to another channel", detail: "A request to move the conversation or use a new contact route", pattern: /\b(text me|message me on|use my new number|new email|personal email|whatsapp|telegram|signal app|don't call|do not call)\b/i },
  { id: "authority", title: "Authority or consequence pressure", detail: "A claimed authority or threat used to prompt compliance", pattern: /\b(ceo|chief executive|police|law enforcement|legal action|arrest|account will be (?:closed|suspended)|lose access|fired|terminate|penalty)\b/i },
];

document.getElementById("triageForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const scenario = document.getElementById("caseType").value;
  const text = caseNotes.value.trim();
  const matches = text ? cueRules.filter((rule) => rule.pattern.test(text)) : [];
  const identityConcern = scenario === "identity";
  const count = matches.length;
  const result = document.getElementById("triageResult");
  const level = document.getElementById("riskLevel");
  const risk = identityConcern ? "HUMAN REVIEW" : count >= 3 ? "ELEVATED REVIEW" : count > 0 ? "VERIFY FIRST" : "NO TEXT SIGNALS";
  level.textContent = risk;
  level.className = `risk-pill ${identityConcern ? "" : count >= 3 ? "high" : count > 0 ? "" : "low"}`;
  document.getElementById("resultTitle").textContent = identityConcern ? "Identity needs an independent check" : count >= 3 ? "Several pressure cues found" : count > 0 ? "A few cues deserve a pause" : text ? "No listed language cues found" : "No message text reviewed";
  document.getElementById("resultSummary").textContent = identityConcern
    ? "This review cannot determine whether a voice or video is genuine. Use a known, independent contact route before authorizing a payment, sharing information, or changing access."
    : text
      ? `${count} of ${cueRules.length} common social-engineering language patterns matched. This describes text only; it is not a fraud determination or a media authenticity check.`
      : "No text was provided, so no language patterns were reviewed. A clear result does not establish that a request, sender, or media file is authentic.";
  const indicators = document.getElementById("resultIndicators");
  const found = matches.map((rule) => `<div class="indicator"><span class="indicator-mark">!</span><div><strong>${escapeHtml(rule.title)}</strong><small>${escapeHtml(rule.detail)}</small></div></div>`);
  if (!text) found.push(`<div class="indicator"><span class="indicator-mark">i</span><div><strong>No text analyzed</strong><small>Only a scenario type was selected.</small></div></div>`);
  if (identityConcern) found.push(`<div class="indicator"><span class="indicator-mark">!</span><div><strong>Media not assessed</strong><small>No audio, video, image, or identity analysis is performed.</small></div></div>`);
  if (text && !count) found.push(`<div class="indicator"><span class="indicator-mark clear">✓</span><div><strong>No listed language patterns</strong><small>The text may still be deceptive or harmful.</small></div></div>`);
  indicators.innerHTML = found.join("");
  document.getElementById("resultNext").textContent = identityConcern
    ? "Call the person using a number you already have. Agree on a private challenge phrase or ask a question a synthetic clip cannot answer. Escalate any payment or access change through normal controls."
    : count > 0
      ? "Pause the request. Contact the person or organization through a number or channel you already trust, and have a second person review any payment or access change."
      : "If the request is unexpected, verify it independently before acting. Never rely on the message’s own link or callback number as the only source of truth.";
  result.hidden = false;
  result.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function renderControls() {
  const done = appState.controls && typeof appState.controls === "object" ? appState.controls : {};
  const host = document.getElementById("controlList");
  host.innerHTML = controlItems.map((item) => {
    const checked = done[item.id] === true;
    return `<div class="control-row${checked ? " is-done" : ""}"><button class="control-check" type="button" data-control="${item.id}" aria-pressed="${checked}" aria-label="${checked ? "Mark as not reviewed" : "Mark as reviewed"}: ${escapeHtml(item.title)}"><svg class="icon"><use href="#i-check"/></svg></button><div class="control-main"><strong>${escapeHtml(item.title)}</strong><p>${escapeHtml(item.detail)}</p></div><span class="control-category">${item.tag}</span></div>`;
  }).join("");
  host.querySelectorAll("[data-control]").forEach((button) => button.addEventListener("click", () => {
    if (!appState.controls || typeof appState.controls !== "object") appState.controls = {};
    const id = button.dataset.control;
    appState.controls[id] = appState.controls[id] !== true;
    saveState();
    renderControls();
  }));
  updateBaseline();
}

function updateBaseline() {
  const done = appState.controls && typeof appState.controls === "object" ? appState.controls : {};
  const count = controlItems.filter((item) => done[item.id] === true).length;
  const percent = Math.round((count / controlItems.length) * 100);
  document.getElementById("baselinePercent").textContent = `${percent}%`;
  document.getElementById("baselineCount").innerHTML = `${count}<span> / ${controlItems.length}</span>`;
  document.getElementById("baselineTitle").textContent = count === 0 ? "Start with the essentials." : count === controlItems.length ? "A strong foundation." : "Good progress. Keep going.";
  document.getElementById("baselineCopy").textContent = count === 0 ? "Mark a control only after you have confirmed it is in place. Your progress is saved on this device." : `${count} control${count === 1 ? "" : "s"} marked as reviewed. This checklist is a reminder, not an independent security assessment.`;
  document.getElementById("baselineSummary").textContent = `${count} of ${controlItems.length} controls reviewed`;
  const next = controlItems.find((item) => done[item.id] !== true);
  document.getElementById("recommendationText").textContent = next ? next.title + ". " + next.detail : "All checklist items are marked. Schedule a periodic review and test recovery steps with your team.";
}

document.getElementById("resetBaseline").addEventListener("click", () => {
  if (!window.confirm("Reset all checklist progress saved in this browser?")) return;
  appState.controls = {};
  saveState();
  renderControls();
  showToast("Security checklist reset.");
});

function renderAudit() {
  const audit = appState.audit && typeof appState.audit === "object" ? appState.audit : {};
  const reviewed = audit.reviewed && typeof audit.reviewed === "object" ? audit.reviewed : {};
  const notes = audit.notes && typeof audit.notes === "object" ? audit.notes : {};
  document.getElementById("systemName").value = typeof audit.systemName === "string" ? audit.systemName : "";
  document.getElementById("systemOwner").value = typeof audit.systemOwner === "string" ? audit.systemOwner : "";
  const host = document.getElementById("auditGrid");
  host.innerHTML = auditDimensions.map((item, index) => {
    const checked = reviewed[item.id] === true;
    return `<article class="audit-card${checked ? " is-reviewed" : ""}"><div class="audit-card-head"><div class="audit-card-title"><span class="audit-number">0${index + 1}</span><h3>${escapeHtml(item.title)}</h3></div><button class="audit-toggle" type="button" data-audit-toggle="${item.id}" aria-pressed="${checked}">${checked ? "REVIEWED ✓" : "MARK REVIEWED"}</button></div><p>${escapeHtml(item.description)}</p><textarea data-audit-note="${item.id}" maxlength="800" aria-label="Notes for ${escapeHtml(item.title)}" placeholder="Notes, evidence, open questions, or owner…">${escapeHtml(typeof notes[item.id] === "string" ? notes[item.id] : "")}</textarea></article>`;
  }).join("");
  host.querySelectorAll("[data-audit-toggle]").forEach((button) => button.addEventListener("click", () => {
    if (!appState.audit || typeof appState.audit !== "object") appState.audit = {};
    if (!appState.audit.reviewed || typeof appState.audit.reviewed !== "object") appState.audit.reviewed = {};
    const id = button.dataset.auditToggle;
    appState.audit.reviewed[id] = appState.audit.reviewed[id] !== true;
    saveState();
    renderAudit();
  }));
  host.querySelectorAll("[data-audit-note]").forEach((textarea) => textarea.addEventListener("input", () => {
    if (!appState.audit || typeof appState.audit !== "object") appState.audit = {};
    if (!appState.audit.notes || typeof appState.audit.notes !== "object") appState.audit.notes = {};
    appState.audit.notes[textarea.dataset.auditNote] = textarea.value;
    saveState();
  }));
  updateAuditSummary();
}

function updateAuditSummary() {
  const audit = appState.audit && typeof appState.audit === "object" ? appState.audit : {};
  const reviewed = audit.reviewed && typeof audit.reviewed === "object" ? audit.reviewed : {};
  const count = auditDimensions.filter((item) => reviewed[item.id] === true).length;
  document.getElementById("auditProgress").textContent = `${count} / ${auditDimensions.length} reviewed`;
  const savedNotes = Object.values(audit.notes || {}).filter((note) => typeof note === "string" && note.trim()).length;
  document.getElementById("auditSummary").textContent = count || savedNotes ? `${count} of ${auditDimensions.length} dimensions reviewed` : "No review started";
}

function downloadAudit() {
  const audit = appState.audit && typeof appState.audit === "object" ? appState.audit : {};
  const reviewed = audit.reviewed && typeof audit.reviewed === "object" ? audit.reviewed : {};
  const notes = audit.notes && typeof audit.notes === "object" ? audit.notes : {};
  const payload = {
    product: "Digital Trust Lab",
    formatVersion: 1,
    exportedAt: new Date().toISOString(),
    system: { name: document.getElementById("systemName").value.trim(), owner: document.getElementById("systemOwner").value.trim() },
    scopeNote: "Human-led preliminary review. This export is not a certification or legal compliance assessment.",
    dimensions: auditDimensions.map((item) => ({ id: item.id, title: item.title, reviewed: reviewed[item.id] === true, notes: typeof notes[item.id] === "string" ? notes[item.id].trim() : "" })),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "digital-trust-ai-review.json";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast("Review downloaded to this device.");
}

document.getElementById("systemName").addEventListener("input", (event) => {
  if (!appState.audit || typeof appState.audit !== "object") appState.audit = {};
  appState.audit.systemName = event.target.value;
  saveState();
});
document.getElementById("systemOwner").addEventListener("input", (event) => {
  if (!appState.audit || typeof appState.audit !== "object") appState.audit = {};
  appState.audit.systemOwner = event.target.value;
  saveState();
});
document.getElementById("exportAudit").addEventListener("click", downloadAudit);
document.getElementById("exportAuditBottom").addEventListener("click", downloadAudit);

renderControls();
renderAudit();


