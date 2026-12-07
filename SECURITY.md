# Security policy

## Scope

Digital Trust Lab is an early, single-user local prototype. It has a loopback FastAPI service for rule-based fraud triage and bounded media metadata inspection. It has no authentication, database, analytics, or external API integrations. Fraud triage applies simple weighted text/URL pattern checks. It is not a forensic detector, identity-verification service, incident-response service, or a source of security or legal assurance.

The app stores dashboard aggregates, SMB checklist progress, and AI review drafts in browser local storage. Triage text and uploaded media are processed by the local service for the request and are not stored by the app. Anyone with access to the same browser profile may be able to access local review drafts. Avoid entering sensitive, regulated, or confidential information. Do not expose the unauthenticated local service to a shared network.

## Reporting a vulnerability

Please do not publish exploitable details, private information, or proof-of-concept payloads in a public issue. If private vulnerability reporting is enabled for this repository, use GitHub's **Security** tab. Otherwise, contact the repository owner privately through GitHub and include only the minimum detail needed to reproduce the issue.

There is no guaranteed response time while the project is a prototype. Please allow the maintainer time to investigate before public disclosure.

## Safe use

- Verify suspicious requests using an independent contact method.
- Do not treat a clean heuristic result as proof that a message, person, or media file is authentic.
- Keep browser and device software updated, and secure the browser profile where review notes are stored.
- Inspect exported AI review files before sharing them; they may contain notes you entered.
