# Contributing

Thanks for helping make Digital Trust Lab more useful and trustworthy.

## Before opening a pull request

- Keep the prototype dependency-free unless a clear need justifies a dependency.
- State user-facing limits clearly. Do not present heuristics as detection, proof, or a guarantee.
- Keep user-entered data on-device unless a future change has a reviewed, explicit privacy design.
- Preserve keyboard access, visible focus, semantic labels, and reduced-motion support.
- Keep examples synthetic. Do not commit real customer data, credentials, or incident details.

## Changes

Describe the user problem, the change, and any privacy or security trade-offs. For interface changes, include a screenshot or a short description of the relevant viewports. Keep pull requests focused so the behavior and limitations are easy to review.

## Local development

Follow the setup steps in `README.md`, then run `python run.py` from the repository root. The FastAPI service serves the frontend and API from the same origin. Run `python -m pytest` and `node --check frontend/app.js` before submitting. Before release, review the interface in current desktop and narrow mobile browsers, test keyboard navigation, and inspect the browser console for errors.
