# NutriBMI Backend Security Review

**Score:** 72/100 (Low Risk)  
**Discovered Endpoints:** 32  
**Findings:** 14 Low | 0 Medium | 0 High | 0 Critical

## Endpoint Inventory
| Method | Route | Auth |
|---|---|---|
| GET | `/api/health` | Public |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | User JWT (authMiddleware) |
| GET | `/api/profile` | User JWT (authMiddleware) |
| PUT | `/api/profile` | User JWT (authMiddleware) |
| PUT | `/api/daily` | User JWT (authMiddleware) |
| GET | `/api/logs` | User JWT (authMiddleware) |
| POST | `/api/logs` | User JWT (authMiddleware) |
| DELETE | `/api/logs/:date` | User JWT (authMiddleware) |
| DELETE | `/api/logs` | User JWT (authMiddleware) |
| GET | `/api/workouts` | User JWT (authMiddleware) |
| POST | `/api/workouts` | User JWT (authMiddleware) |
| DELETE | `/api/workouts/:id` | User JWT (authMiddleware) |
| POST | `/api/workouts/complete` | User JWT (authMiddleware) |
| GET | `/api/recipes` | User JWT (authMiddleware) |
| POST | `/api/recipes` | User JWT (authMiddleware) |
| GET | `/api/tips` | User JWT (authMiddleware) |
| GET | `/api/quotes/daily` | User JWT (authMiddleware) |
| GET | `/api/foods` | User JWT (authMiddleware) |
| POST | `/api/foods` | User JWT (authMiddleware) |
| POST | `/api/food/analyze` | User JWT (authMiddleware) |
| POST | `/api/admin/login` | Public |
| GET | `/api/admin/me` | Admin JWT (adminMiddleware) |
| GET | `/api/admin/database` | Admin JWT (adminMiddleware) |
| DELETE | `/api/admin/users/:userId` | Admin JWT (adminMiddleware) |
| POST | `/api/admin/workouts` | Admin JWT (adminMiddleware) |
| DELETE | `/api/admin/workouts/:id` | Admin JWT (adminMiddleware) |
| POST | `/api/admin/recipes` | Admin JWT (adminMiddleware) |
| DELETE | `/api/admin/recipes/:id` | Admin JWT (adminMiddleware) |
| POST | `/api/admin/foods` | Admin JWT (adminMiddleware) |
| DELETE | `/api/admin/foods/:key` | Admin JWT (adminMiddleware) |

## Findings
| ID | Severity | Finding | File | Recommendation |
|---|---|---|---|---|
| API-01 | Low | Fallback JWT_SECRET string in code if env var missing | `backend/server.js` | Fail fast on startup if JWT_SECRET is not set in production. |
| API-02 | Low | Wildcard CORS Access-Control-Allow-Origin: * | `backend/server.js` | Restrict CORS origins to known frontend domains in production. |
| API-03 | Low | No HTTP rate-limiting middleware on auth endpoints | `backend/server.js` | Add express-rate-limit on /api/auth/login and /api/admin/login. |
| API-04 | Low | Missing Helmet security headers middleware | `backend/server.js` | Add helmet() middleware for HSTS, X-Content-Type-Options, and referrer policy. |
| API-05 | Low | JSON body limit set to 10mb globally | `backend/server.js` | Apply 10mb limit only to /api/food/analyze image uploads and use 100kb elsewhere. |
| API-06 | Low | Default admin credentials fallback in code when env unset | `backend/server.js` | Require ADMIN_EMAIL and ADMIN_PASSWORD via secrets manager in production. |
| API-07 | Low | JWT expiration fixed at 7d without refresh-token rotation | `backend/server.js` | Use short-lived access tokens with refresh token rotation. |
| API-08 | Low | bcrypt SALT_ROUNDS set to 10 | `backend/server.js` | Consider SALT_ROUNDS = 12 for stronger offline brute-force resistance. |
| API-09 | Low | Public /api/health exposes activeDbType string | `backend/server.js` | Return only { ok: true } in production health checks. |
| API-10 | Low | DNS server override (8.8.8.8 / 1.1.1.1) for SRV resolution | `backend/db.js` | Keep optional via env flag for environments with corporate DNS policies. |
| API-11 | Low | Local JSON fallback storage is unencrypted on disk | `backend/db.js` | Disable local JSON fallback in production mode when MongoDB Atlas is mandatory. |
| API-12 | Low | Verbose console error logging on caught exceptions | `backend/server.js` | Use structured logger with PII/token redaction. |
| API-13 | Low | No request schema validation library (e.g. Zod/Joi) | `backend/server.js` | Validate request bodies with strict JSON schemas. |
| API-14 | Low | Dependencies should be audited regularly for upstream patches | `backend/package.json` | Monitor bcryptjs, dotenv, express, jsonwebtoken, mongoose, mysql2, nodemon with npm audit. |
