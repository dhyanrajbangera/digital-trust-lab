# Product brief

## Why this exists

People and small teams face a mix of impersonation, account compromise, data loss, and poorly understood AI systems. The same response does not fit every problem. Digital Trust Lab groups small, actionable review workflows while keeping their limits visible.

## Initial audience

- A small-business owner or operations lead who needs a first pass at security hygiene.
- A bank, finance, or support employee who needs a repeatable way to triage a suspicious request.
- A product, risk, or operations lead who wants to structure a human review of an AI use case.

The current app is a personal browser prototype, not a shared team workspace. It has no roles, case management, audit log, or central administration.

## Current experience

1. **Fraud intelligence:** a local API applies explainable language and URL structure rules, paired with independent verification guidance.
2. **Media intelligence:** a bounded local API validates supported media signatures and reads limited metadata; forensic model output remains unavailable until a real provider exists.
3. **SMB security:** a nine-control checklist with on-device progress and an assessment export.
4. **AI safety auditor:** an eight-dimension human-led assessment with severity, notes, mitigation prompts, a local draft, and JSON export.
5. **Dashboard:** actual browser-local workflow counts, score distribution, recent rule-score trend, assessment progress, recent activity, and local API status.

## Product principles

- **Signals support judgment:** show which cues matched and what the tool cannot assess.
- **Minimize data:** avoid collecting information that the workflow does not need.
- **Human review for consequential choices:** do not automate account blocks, payment decisions, identity claims, or system approvals.
- **Actionable over performative:** make the next step concrete and appropriately scoped.
- **Accessible by default:** support keyboard use, readable contrast, clear labels, and reduced motion.

## Boundaries and risks

- Rule-based text and URL heuristics can miss attacks and flag benign messages. A clean result is not evidence of authenticity.
- Text analysis cannot inspect image, audio, or video artifacts and cannot prove who sent a message.
- A checklist can create false confidence if it is treated as a full assessment or if controls are marked without evidence.
- Browser-local drafts and dashboard aggregates are not encrypted by this application and are available to anyone who can use the same browser profile.
- AI review prompts are not a legal compliance mapping, model evaluation, certification, or substitute for affected-user input.

## Responsible next steps

1. Validate the checklists and verification guidance with small-business operators and financial abuse specialists.
2. Add versioned, sourced guidance and evidence references to baseline controls.
3. Define an evaluation set and measure false positives, false negatives, and subgroup effects before making any fraud-scoring claims.
4. If media analysis is considered, select a validated, licensed model; define consent, retention, data residency, adversarial testing, and human escalation before collecting media.
5. Extend AI assurance with evidence ownership, review dates, unresolved-risk tracking, and a transparent framework mapping.
6. Conduct an accessibility review and independent security review before any production deployment.

## Success measures to validate

- People can identify a safe, independent verification step after triage.
- Small teams can turn a checklist gap into an owned action without mistaking completion for certification.
- AI reviewers can document scope, unresolved questions, evidence, and accountable owners in an exportable record.
- Users understand what data stays in the browser and what the prototype cannot decide.
