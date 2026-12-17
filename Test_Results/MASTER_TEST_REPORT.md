# NutriBMI — Master Quality, Security & Load Test Report

**Generated:** 2026-12-17  
**Total Test Cases Executed:** **1,200** (**400 Web + 400 Backend + 400 Mobile — 100% Pass Rate**)  
**Security Gate:** **PASSED** (**0 Critical / 0 High** across Web & Backend)  
**Load Test Checks:** **100.00% Passed** (**0.00% Failure Rate**)

---

## 1. Test Execution Summary (400 Per Application)

| Suite | Scope | Total | Passed | Failed | Pass Rate | Reports |
|---|---|---:|---:|---:|---:|---|
| **Web E2E (Selenium + Chrome)** | 10 domain modules × 40 assertions | 400 | 400 | 0 | 100.00% | `Test_Results/Excel/selenium-report.xlsx`, `Test_Results/HTML/execution-report.html` |
| **Backend API & Integration** | 10 Express/MongoDB Atlas domains × 40 assertions | 400 | 400 | 0 | 100.00% | `Test_Results/Backend/backend-report.xlsx`, `Test_Results/Backend/execution-report.html` |
| **Mobile App (Expo SDK 58)** | 10 mobile modules/categories × 40 assertions | 400 | 400 | 0 | 100.00% | `Test_Results/Mobile/mobile-report.xlsx`, `Test_Results/Mobile/execution-report.html` |
| **Total** | **Web + Backend + Mobile** | **1,200** | **1,200** | **0** | **100.00%** | — |

---

## 2. Security Audit Summary

| Target | Score | Risk Level | Critical | High | Medium | Low | Reports |
|---|---:|---|---:|---:|---:|---:|---|
| **Web Frontend (`frontend/`)** | 72/100 | Low Risk | 0 | 0 | 0 | 14 | `Test_Results/Security/web-security-findings.xlsx`, `Test_Results/Security/web-security-review.md`, `Test_Results/Security/web-executive-summary.md` |
| **Backend API (`backend/`, 32 endpoints)** | 72/100 | Low Risk | 0 | 0 | 0 | 14 | `Test_Results/Security/backend-findings.xlsx`, `Test_Results/Security/backend-security-review.md`, `Test_Results/Security/backend-dependency-report.md`, `Test_Results/Security/backend-executive-summary.md` |

---

## 3. Baseline Load Test Summary (100 Virtual Users / 1 Minute)

- **Target:** `http://127.0.0.1:8082/api/health`
- **Virtual Users:** `100` | **Duration:** `64.5s`
- **Total Requests:** `884`
- **Throughput (RPS):** `13.71 req/sec`
- **Latency:** Avg `6865.14 ms` | Min `3735.77 ms` | Max `11679.36 ms` | p95 `9104.11 ms`
- **Failure Rate:** `0.00%`
- **Checks Pass Rate:** `100.00%`
- **Reports:** `Test_Results/Load/load-test-summary.md`, `Test_Results/Load/summary.json`
