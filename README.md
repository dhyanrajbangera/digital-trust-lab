# Digital Trust Lab

**A practical workspace for reviewing fraud signals, improving small-business security basics, and asking better questions about AI.**

Digital Trust Lab is a local-first, no-dependency web prototype. It brings three lightweight workflows into one place: message triage, a small-business security baseline, and a human-led AI system review.

> **Prototype notice** — Fraud triage uses transparent text heuristics. It does not detect deepfakes or authenticate people, media, links, or senders. The checklists are educational starting points, not security assessments, certifications, or legal advice.

## Try it

Open `index.html` in a modern browser. For a local web server, run this from the project directory:

```sh
python -m http.server 8000
```

Then visit <http://localhost:8000>. No build step, package install, account, or API key is needed.

## Workflows

### Fraud triage

Paste a suspicious message or describe observed cues. The browser checks the text for six common social-engineering patterns: urgency, secrecy, unusual payment methods, credential requests, channel changes, and authority pressure. The result shows the matched patterns and a safer next step.

The tool does not upload or save triage text. For possible voice or video impersonation, verify through a number or channel already known to you, use an agreed challenge phrase where appropriate, and follow your organization’s payment and escalation controls. A heuristic result cannot confirm or rule out fraud.

### Small-business protection

Review eight practical controls covering account security, backups, updates, access, staff verification, device protection, and incident readiness. Progress is stored in this browser’s local storage so you can pick it up later on the same device.

### AI assurance

Capture a system or use case, an owner, and notes across six review dimensions: purpose, data and privacy, quality and fairness, transparency, human oversight, and security and misuse. Download a JSON copy for your own records.

The review fields and progress are saved in this browser’s local storage. The export is generated on your device. Do not enter sensitive or confidential material into a shared or unmanaged device.

## Privacy and security

- The app has no backend and does not send submitted text or review notes to a server.
- No analytics, third-party scripts, remote fonts, or external APIs are included.
- Fraud triage text exists only in the current page session; it is not saved.
- Checklist progress and AI review notes are saved in browser local storage on the current device. Clearing that site data removes them.
- This prototype is not suitable for processing regulated, confidential, or personally identifiable information.
- See [SECURITY.md](SECURITY.md) for responsible vulnerability reporting.

## Project structure

```text
index.html       Accessible single-page application shell
styles.css       Responsive visual system and component styles
app.js           Local workflows, heuristics, and browser storage
SECURITY.md      Scope and vulnerability reporting guidance
CONTRIBUTING.md  Contribution expectations
docs/            Product scope and next steps
```

## Product direction

This first version favors transparent, useful workflows over claims of automated truth. See [the product brief](docs/PRODUCT_BRIEF.md) for intended users, boundaries, and a responsible path toward future capabilities.

## License

No open-source license has been selected yet. Until a license is added, standard copyright applies.

