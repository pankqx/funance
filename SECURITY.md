# Security notes for Ticklore

Ticklore is a static, client-only web app. This is what was reviewed on 24 December 2026 and how each risk is handled.

| Area | Risk | How it is handled |
|---|---|---|
| Script injection (XSS) | Lesson text, journal notes, nicknames or imported backups rendering as HTML | No `innerHTML` or `dangerouslySetInnerHTML` anywhere. Lesson formatting uses a tiny parser that only creates React text, bold, italic and code nodes. All user text is rendered by React, which escapes it. |
| Content Security Policy | Injected or third-party scripts | `script-src 'self'`, `connect-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'none'`. No external scripts, fonts or images. |
| Stored data | localStorage edited by hand or by another script | Every read goes through `sanitizeState`: types checked, enums whitelisted, numbers clamped, strings length-capped, ids matched against `^[a-z0-9-]{1,80}$`, list sizes capped. Bad data falls back to defaults. |
| Backup import | Huge or malicious JSON, prototype pollution | 1 MB limit, `v` field required, then the same sanitizer; `__proto__` keys are dropped because they fail the id check and objects are rebuilt field by field. Covered by tests. |
| Storage blocked | Browsers that throw on localStorage access | Access is wrapped; the app keeps working in memory. |
| Runaway loops | Mining demos hashing forever | Loops are capped, yield to the page and stop when the user leaves. |
| Network / tracking | Leaking learner data | The app makes no network requests at all. |
| Dependencies | Supply chain | Only `react`, `react-dom` and `react-router-dom` at runtime; lockfile committed; `npm audit` reported 0 vulnerabilities. |
| New code, 24 December 2026 redesign | Flowcharts, step diagrams, quick checks and guided labs | Diagrams are drawn as React SVG from lesson data (no HTML strings); text goes through the same safe parser. Guided lab scores are stored as a whitelisted id-to-number map, clamped to 0-100 and capped at 100 entries in `sanitizeState`. No new dependencies; `npm audit` still 0. |
| Source maps | Exposing source | Disabled in production builds. |
| Clickjacking | Framing by another site | GitHub Pages cannot send `frame-ancestors` headers. The only destructive action (delete all data) needs a two-step confirmation, so the impact is low. If the app moves to a host with header support, add `Content-Security-Policy: frame-ancestors 'none'`. |
| Financial regulation | Being seen as advice | No real prices, no securities named for buying or selling, education-only disclaimers on every page. |

To report a problem, open an issue in the repository.
