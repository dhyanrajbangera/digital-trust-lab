# Security policy

## Scope

Digital Trust Lab is an early, static prototype. It has no server-side processing, authentication, backend, analytics, or external API integrations. Fraud triage applies simple, client-side text pattern checks. It is not a forensic detector, identity-verification service, incident-response service, or a source of security or legal assurance.

The app stores SMB checklist progress and AI review drafts in browser local storage. Triage text is not stored. Anyone with access to the same browser profile may be able to access locally stored review drafts. Avoid entering sensitive, regulated, or confidential information.

## Reporting a vulnerability

Please do not publish exploitable details, private information, or proof-of-concept payloads in a public issue. If private vulnerability reporting is enabled for this repository, use GitHub's **Security** tab. Otherwise, contact the repository owner privately through GitHub and include only the minimum detail needed to reproduce the issue.

There is no guaranteed response time while the project is a prototype. Please allow the maintainer time to investigate before public disclosure.

## Safe use

- Verify suspicious requests using an independent contact method.
- Do not treat a clean heuristic result as proof that a message, person, or media file is authentic.
- Keep browser and device software updated, and secure the browser profile where review notes are stored.
- Inspect exported AI review files before sharing them; they may contain notes you entered.

