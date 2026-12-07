# Roadmap

This roadmap reflects current gaps, not a commitment that any detector has been validated.

## Complete before a production pilot

- Independent security and privacy review; define a threat model and supported deployment boundary.
- Accessibility audit across keyboard, screen-reader, contrast, zoom, reduced motion, and narrow viewports.
- Establish a representative evaluation corpus for fraud rules; document precision/recall and subgroup limits before changing scoring claims.
- Define secure account, authorization, retention, deletion, backup, and audit-log requirements before adding multi-user or server-side storage.
- Add dependency scanning, secret scanning, and a supported update cadence.
- Add application monitoring that never captures user message text, uploaded media, or AI review notes.

## Fraud intelligence

- Add optional, clearly labeled threat-intelligence lookups only after privacy, provider, rate, and caching behavior are specified.
- Add safe domain normalization and display safeguards; never navigate or preview a submitted destination implicitly.
- Evaluate rules using benign and malicious examples, record rule versions, and support versioned explanations.

## Media intelligence

- Select a real, licensed, maintained image/video forensic model only after independent benchmark review.
- Define allowed formats, decode sandbox, resource/time limits, metadata handling, consent, and deletion behavior.
- Present provider, model version, evaluation date, calibrated meaning, and uncertainty alongside any real output.
- Consider local inference first; keep the no-model path clear and fully functional.

## Small-business security

- Add sourced guidance and references to each control.
- Let operators define accountable owners and target review dates in an exportable action plan.
- Have small-business security practitioners validate priority ordering and plain-language wording.

## AI safety auditor

- Map dimensions to a chosen public framework only after deciding the target jurisdiction and intended users.
- Add evidence references, review participants, system lifecycle stage, residual risk, and approvals without implying certification.
- Validate the rubric with affected communities, product owners, security specialists, and privacy counsel.

## Platform readiness

- Decide whether a shared hosted product is in scope. If so, design identity, tenant isolation, CSRF protection, secure storage, encryption, backups, export/deletion, and operational ownership before implementation.
- Add PostgreSQL or another database only when server-side shared state is a documented requirement.
- Add formal API versioning and migrations when the API is consumed by external clients.
