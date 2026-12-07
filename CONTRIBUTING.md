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

Open `index.html` directly or run `python -m http.server 8000` from the repository root. The app has no build step. Before submitting, review your changes in a current desktop browser and a narrow mobile viewport, and inspect the browser console for errors.

