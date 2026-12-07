# Digital Trust Lab

**A local-first cybersecurity workspace for explainable fraud triage, media intake, small-business security, and human-led AI system reviews.**

Digital Trust Lab is a responsive web application with a small FastAPI service. It keeps the experience usable without a paid AI service or external runtime dependency. The initial implementation emphasizes explainable rules, bounded local inspection, and clearly labeled capabilities.

> **Prototype scope:** Fraud risk scores are weighted rule matches, not probabilities or fraud findings. Media intake reads basic file/container metadata; no deepfake or manipulation detector is configured. SMB and AI reports are self-reported review records, not security audits, model evaluations, certifications, or legal advice.

## Capabilities

### Fraud intelligence

- Analyze message text for urgency, secrecy, unusual payment requests, credential requests, channel changes, and authority pressure.
- Inspect URL structure for HTTP transport, public shorteners, raw IP hosts, punycode, embedded user information, and non-standard ports.
- Never visit submitted URLs or make DNS, reputation, or threat-feed requests.
- Return the weighted score, risk category (Low, Medium, High, Critical), matched indicators, and protective next steps.
- Keep submitted text out of logs and storage. The local API receives it in memory for the request and returns a no-store response.

### Media intelligence

- Accept JPEG, PNG, GIF, WebP, MP4, MOV, and WebM files up to a configurable limit (15 MB by default).
- Check file extension, declared content type, and file signature; read basic image dimensions without extracting EXIF/GPS data.
- Inspect in memory only. Uploaded bytes are neither executed nor written by this app to disk.
- Expose a typed forensic provider interface. The default provider reports **unavailable**, with a null confidence, until a real, evaluated model is integrated.

Video duration, codecs, embedded metadata, and forensic authenticity are not currently analyzed.

### Small-business security

Review nine controls across identity, backups, updates, access, staff awareness, devices, encryption, and incident response. The UI shows checklist completion and next actions. Download a JSON report listing reviewed controls and prioritized follow-up prompts. The score reflects only user-marked checklist completion; it does not establish control effectiveness.

### AI safety auditor

Record a system name, owner, evidence and notes, and a human-selected finding for eight dimensions: purpose, privacy, data leakage, fairness, transparency, reliability, security, and oversight. The export includes the assessment status, severity, notes, and a specific mitigation prompt. Unassessed areas remain distinct from “no finding recorded.”

### Security intelligence dashboard

The dashboard displays actual counters derived from completed workflows in the current browser: analysis count, high/critical triage count, risk distribution, recent rule-based score trend, SMB checklist completion, AI assessment progress, and a local API health indicator. No live threat statistics are displayed. Activity summaries and chart data remain in local browser storage.

## Quick start

Requires Python 3.11 or newer. The backend binds to loopback (`127.0.0.1`) by default.

### Windows PowerShell

```powershell
py -3 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
python run.py
```

### macOS / Linux

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-dev.txt
python run.py
```

Open <http://127.0.0.1:8000>. Interactive API docs are at <http://127.0.0.1:8000/api/docs>. No account, API key, database, remote AI provider, or frontend build step is required.

Do not change the host to a network-facing address for an untrusted environment: this prototype does not implement authentication or multi-user authorization.

## Configuration

Copy `.env.example` to `.env` if you use an environment loader of your choice, or define the variables in your shell. The application reads its settings from the process environment; it does not automatically parse a `.env` file.

| Variable | Default | Range / purpose |
| --- | --- | --- |
| `DTL_HOST` | `127.0.0.1` | `run.py` permits loopback addresses only. |
| `DTL_PORT` | `8000` | Local service port, 1–65535. |
| `DTL_MAX_UPLOAD_MB` | `15` | Media request body cap, 1–50 MB. |
| `DTL_RATE_LIMIT_PER_MINUTE` | `30` | Mutating API request cap per client address. |

The API rejects startup configuration outside these ranges. There are no API keys or other secrets in this project.

## API reference

All endpoints are served by the local FastAPI application. API responses are marked `Cache-Control: no-store`.

### `GET /api/health`

Returns service status, media-model availability, and persistence mode.

### `GET /api/config`

Returns the upload limit, accepted extensions, and whether a media model is configured.

### `POST /api/fraud/analyze`

Example JSON request:

```json
{
  "text": "Urgent: buy gift cards and send me the codes. Keep this confidential.",
  "url": "http://bit.ly/example",
  "scenario": "payment"
}
```

`text` is optional when `url` is supplied. `scenario` is one of `payment`, `identity`, `account`, or `message`. Only absolute HTTP/HTTPS URLs are accepted. Extra fields are rejected. The response contains `analysis_type`, `model_status`, `risk_score`, `risk_category`, `indicators`, `recommendation`, and limitations. The score is the capped sum of configured rule weights; it is not a calibrated likelihood.

### `POST /api/media/inspect`

Send raw file bytes with `Content-Type: application/octet-stream`, `X-File-Name: photo.png`, and `X-Declared-Content-Type: image/png`. The response contains metadata, a forensic analysis status, and a memory-only storage declaration. Invalid signatures, mismatched extensions/types, empty files, oversized bodies, and excessive image dimensions are rejected with safe errors.

## Architecture

```text
frontend/                 Responsive static single-page app
  index.html              Semantic views and accessible forms
  styles.css              Responsive dark interface
  app.js                  Local state, rendering, and API client
backend/app/
  main.py                 FastAPI application, safe errors, headers, rate limiter
  schemas.py              Strict request validation
  routes/fraud.py         Fraud API route
  routes/media.py         Bounded raw-body media intake
  services/               Deterministic rule engine and signature inspection
  providers/media.py      Pluggable forensic model protocol and unavailable default
backend/tests/            API and domain tests
docs/                     Architecture, roadmap, and product brief
```

The app is intentionally single-user and local-only. Frontend progress, counts, trend data, and review notes are stored in that browser profile's `localStorage`. Fraud text and media bytes are not persisted. There is no database, account system, shared workspace, or server-side history.

## Development and checks

```sh
python -m pytest
node --check frontend/app.js
```

Before release, also check the responsive layouts in current desktop and mobile browsers, keyboard navigation, and browser console. See [architecture notes](docs/ARCHITECTURE.md), [roadmap](docs/ROADMAP.md), [security policy](SECURITY.md), and [contribution guidance](CONTRIBUTING.md).

## License

No open-source license has been selected yet. Until one is added, standard copyright applies.
