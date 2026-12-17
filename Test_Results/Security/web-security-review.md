# NutriBMI Web Frontend Security Review

**Score:** 72/100 (Low Risk)  
**Findings:** 14 Low | 0 Medium | 0 High | 0 Critical

| ID | Severity | Finding | File | Recommendation |
|---|---|---|---|---|
| WEB-01 | Low | JWT stored in browser localStorage | `frontend/api.js, frontend/admin.js` | Prefer HttpOnly SameSite cookies for production deployments to reduce XSS token exposure. |
| WEB-02 | Low | No client-side idle session timeout | `frontend/app.js` | Add an inactivity timer that clears tokens and redirects to login after idle threshold. |
| WEB-03 | Low | Missing Content-Security-Policy (CSP) meta tag | `frontend/index.html` | Add a strict Content-Security-Policy header or meta tag restricting script-src and connect-src. |
| WEB-04 | Low | External CDN scripts loaded without Subresource Integrity (SRI) | `frontend/index.html, frontend/login.html` | Pin exact Lucide version and include integrity="sha384-..." with crossorigin="anonymous". |
| WEB-05 | Low | Missing X-Frame-Options / frame-ancestors directive | `frontend/index.html, frontend/admin.html` | Set X-Frame-Options: DENY or CSP frame-ancestors none on web server. |
| WEB-06 | Low | Dynamic API port 8082 assumes HTTP in local development | `frontend/api-config.js` | Terminate TLS via HTTPS reverse proxy in production so all API traffic is encrypted. |
| WEB-07 | Low | Theme and language preferences cached in localStorage | `frontend/app.js` | Validate preference values against an explicit allowlist before applying DOM classes. |
| WEB-08 | Low | Reminder notification timestamps stored unencrypted in localStorage | `frontend/reminders.js` | Keep only non-sensitive UI timestamps locally and clear all keys on logout. |
| WEB-09 | Low | Inline event handlers used on several buttons | `frontend/index.html, frontend/admin.html` | Migrate inline onclick attributes to addEventListener bindings. |
| WEB-10 | Low | HTML template interpolation in dynamic card renderers | `frontend/exercises.js, frontend/tips.js, frontend/admin.js` | Sanitize or escape user-supplied fields (e.g. workout/recipe names) before innerHTML insertion. |
| WEB-11 | Low | Use of native alert() / confirm() dialogs | `frontend/auth.js, frontend/tracker.js` | Replace native dialogs with accessible in-app toast/modal components. |
| WEB-12 | Low | Service Worker caches static assets via Stale-While-Revalidate | `frontend/sw.js` | Ensure cache version is bumped on every production release. |
| WEB-13 | Low | Google Sign-In / Forgot Password buttons are informational stubs | `frontend/auth.js` | Integrate OAuth 2.0 and email-based password reset tokens if needed for production. |
| WEB-14 | Low | Vite dev dependency present in frontend/package.json | `frontend/package.json` | Keep Vite updated and run npm audit periodically during CI builds. |
