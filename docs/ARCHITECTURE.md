# Architecture and trust boundaries

## Runtime

The application is a local-first, single-user tool. A static frontend is served by FastAPI on loopback. The frontend stores user-entered review data and the minimum dashboard aggregates in the current browser profile. The service has no database, authentication, analytics, remote model provider, or persistent upload store.

```text
Browser local storage ── dashboard aggregates, SMB checklist, AI review draft
        │
        ├── POST /api/fraud/analyze ── Pydantic validation ── deterministic rules
        │                                                      (no network access)
        └── POST /api/media/inspect ── bounded request body ── signature validation
                                                             ── metadata reader
                                                             ── model provider seam
                                                                (unavailable default)
```

## Modules

- `backend/app/main.py`: application factory instance, API docs path, security response headers, safe error responses, per-client in-memory rate limit, health and configuration endpoints, and frontend mount.
- `backend/app/schemas.py`: strict fraud request schema, URL scheme/shape checks, and useful content validation. Validation errors intentionally omit submitted values.
- `backend/app/services/fraud_analyzer.py`: deterministic, explainable weighted rules for message language and URL structure. It does not fetch URLs, resolve hosts, or claim a probability.
- `backend/app/services/media_inspection.py`: filename normalization, supported extension and magic-byte validation, bounded image-header parsing, and dimension limits. No EXIF extraction, full image decode, or persistent write occurs.
- `backend/app/providers/media.py`: typed protocol for a future model and an unavailable default that never returns a synthetic prediction.
- `frontend/app.js`: browser-local state, dashboard aggregation, presentation, API client, report exports, and form state.

## Data flow and retention

Fraud text, URLs, and uploaded bytes are sent to a service listening on loopback. The API parses them in memory and responds with `Cache-Control: no-store`; it does not log request bodies. The application does not retain them. Server log output should still be treated as local operational data because request paths, timing, and host process information can be visible to the device operator.

Checklist state, fraud score aggregates, timestamps, AI notes, and findings are kept in browser `localStorage`. This data is not encrypted by the application and is readable by someone with access to the browser profile. JSON exports are saved by the browser's normal download mechanism and should be reviewed before sharing.

## Risk controls in the prototype

- Bind to loopback by default and reject a non-loopback host in `run.py`.
- Avoid user accounts, external APIs, and persistent secrets.
- Use Pydantic validation, strict allowed fields, and a safe validation error handler.
- Bound upload request bodies while streaming; validate both filename extension and file signature.
- Do not execute or persist uploaded files. Check image dimensions before reporting them.
- Apply a small in-memory write-request rate limit and no-store API response policy.
- Return generic internal error content; log exceptions without body content.
- Use CSP-compatible local scripts and styles; keep application assets first-party.

## Known limitations

- No authentication, authorization, tenant isolation, CSRF token, database, central audit log, or production deployment profile.
- The rate limiter is per-process and in-memory; it is not a production abuse control.
- The service is not designed for public internet exposure or concurrent multi-user operation.
- Pattern matching may miss attacks and flag legitimate language; thresholds have not been calibrated against a representative evaluation corpus.
- URL checks are syntax-only and do not establish domain age, reputation, ownership, or safety.
- Media inspection recognizes a small set of signatures and reads basic dimensions. It does not decode full media, inspect video metadata, or detect manipulation.
- Browser local storage is neither encrypted nor backed up by the application.

## Future model integration

An implementation of `MediaAnalyzer` must identify a real model/provider, version, supported media types, evaluation scope, limitations, and confidence semantics. Confidence must be omitted unless the provider returns it from an actual inference. Any remote provider would require explicit data flow, consent, retention, and credential design before use. Optional local inference must keep the app functional when the model is absent.
