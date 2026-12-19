# NutriBMI — Full-Stack Health, Fitness & Nutrition Platform

A full-stack health monitoring platform with **Web (Vite PWA)**, **Admin Control Portal**, **Mobile App (React Native / Expo SDK 58)**, and **Node.js + Express + MongoDB Atlas** backend.

---

## Tech Stack

- **Backend:** Node.js, Express (`port 8082`), Mongoose, MongoDB Atlas, JWT (`jsonwebtoken`), `bcryptjs`, Google Gemini API (`gemini-2.5-flash` optional)
- **Web Frontend:** HTML5, CSS3, Vanilla JS, Vite (`port 5173`), Lucide Icons, PWA Service Worker
- **Mobile App:** React Native (`0.88.2`), React (`19.3.0`), Expo SDK 58 (`expo@^58.1.4`), Expo Go, Cloudflare Quick Tunnel (`cloudflared`)
- **Testing & CI/CD:** Mocha, Selenium WebDriver (Headless Chrome), WebDriverIO/Appium, ExcelJS, k6, GitHub Actions

---

## Project Structure

```text
nutribmi/
├── backend/                  # Express REST API & MongoDB Atlas connector (port 8082)
│   ├── .env.example          # Environment variable template
│   ├── db.js                 # Mongoose schemas, Atlas DNS resolver & local fallback
│   ├── seedData.js           # Dynamic workouts, recipes, tips, quotes & foods seed data
│   ├── server.js             # REST endpoints (User, Admin, Workouts, Recipes, Tips, Scanner)
│   ├── scripts/              # Security audit & k6/Node load testing scripts
│   └── tests/                # Backend 400-test API suite
├── frontend/                 # Web PWA & Admin Control Center (Vite port 5173)
│   ├── login.html            # User Sign In
│   ├── signup.html           # User Registration
│   ├── index.html            # User Dashboard, BMI, Logs, Fitness Hub, Nutrition
│   ├── admin-login.html      # Separate Admin Portal Sign In
│   └── admin.html            # Admin Control Center
├── mobile/                   # Expo SDK 58 React Native mobile app
│   ├── App.js
│   ├── start-tunnel.js       # Dual Cloudflare tunnel launcher (8081 + 8082)
│   └── src/
├── NutriBMIE2E/              # Web E2E (1,450 & 400 tests) + Web Security Audit
├── NutriBMIMobileTests/      # Mobile E2E (400 & 1,111 tests) + Appium CI config
├── Test_Results/             # Generated Excel, HTML, JSON, Logs & Markdown reports
└── .github/workflows/        # GitHub Actions pipelines (Web/Pages, Security, Mobile, Load)
```

---

## 1. Prerequisites

- **Node.js** `v22+` and `npm`
- **MongoDB Atlas** cluster (or local JSON fallback if offline)
- **Google Chrome** (for headless Selenium E2E tests)
- **Expo Go** app on Android/iOS (SDK 58 compatible) for mobile testing

---

## 2. Clone & Environment Setup

```bash
git clone https://github.com/saivardhan6699/PDD-Project-.git
cd PDD-Project-
```

Create `backend/.env` from `backend/.env.example`:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?appName=NutriBMI
PORT=8082
JWT_SECRET=change-this-secret-in-production
ADMIN_EMAIL=admin@nutribmi.com
ADMIN_PASSWORD=admin123
```

Install dependencies for each module:

```powershell
cd backend; npm install
cd ..\frontend; npm install
cd ..\mobile; npm install
cd ..\NutriBMIE2E; npm install
cd ..
```

---

## 3. Running End-to-End in VS Code

Open the VS Code Integrated Terminal (`Ctrl + ~`) and start each service in its own terminal tab (`+`).

### Tab 1 — Backend REST API (`http://127.0.0.1:8082`)

```powershell
cd backend
npm run dev
```

Verify health in your browser or terminal:
`http://127.0.0.1:8082/api/health` → `{"ok":true,"db":"mongo_atlas"}`

### Tab 2 — Web Frontend & Admin Portal (`http://localhost:5173`)

```powershell
cd frontend
npm run dev
```

- **User Login:** `http://localhost:5173/login.html` *(requires `@gmail.com` email + 10-digit phone on signup)*
- **Admin Login:** `http://localhost:5173/admin-login.html` *(default: `admin@nutribmi.com` / `admin123`)*

### Tab 3 — Mobile App (Expo Go)

#### Option A: Same Wi-Fi or Phone Hotspot (Recommended)

1. Connect your PC and phone to the **same Wi-Fi** (or turn on your **Phone Hotspot** and connect your PC to it).
2. *(One-time Windows Firewall setup — run PowerShell as Administrator):*
   ```powershell
   New-NetFirewallRule -DisplayName "NutriBMI Expo & API" -Direction Inbound -Protocol TCP -LocalPort 8081,8082 -Action Allow
   ```
3. Start Expo:
   ```powershell
   cd mobile
   npm start
   ```
4. Scan the QR code with **Expo Go**. The app automatically detects your PC's Wi-Fi IP and connects to port `8082`.

#### Option B: Different Networks (Cloudflare Quick Tunnel)

If your phone and PC are on separate networks:

```powershell
cd mobile
npm run tunnel
```

This opens Cloudflare tunnels for both Backend (`8082`) and Expo Metro (`8081`) automatically. Scan the generated QR code in **Expo Go**.

---

## 4. Running Automated Tests, Security Audits & Load Tests

Make sure the **Backend (`port 8082`)** is running in Tab 1, then run from the repository root:

```powershell
$env:NODE_PATH = "$PWD\NutriBMIE2E\node_modules"

# 1. Full 1,450-Test Automation Suite (Auth & E2E, Load, APM, Vulnerability)
cd NutriBMIE2E
npx mocha tests/full_suite_1450.test.js --reporter utils/fullSuiteReporter.js --timeout 90000
cd ..

# 2. Individual 400-Test Suites (Web, Backend, Mobile)
cd NutriBMIE2E; npm run test:web; cd ..
node backend/scripts/runBackend400.js
node NutriBMIMobileTests/scripts/runLocalMobileSuite.js

# 3. Web & Backend Security Reviews
node NutriBMIE2E/scripts/generateWebSecuritySuite.js
node backend/scripts/generateSecuritySuite.js

# 4. Baseline Load Test (100 Virtual Users for 1 Minute)
node backend/scripts/runLoadTestLocal.js
node backend/scripts/parseK6Summary.js Test_Results/Load/summary.json
```

### Viewing Generated Reports

- **Interactive Test Dashboard:** `Test_Results/HTML/dashboard.html`
- **Detailed Execution Log:** `Test_Results/HTML/execution-report.html`
- **Excel Workbooks:** `Test_Results/Excel/Automation_Test_Report.xlsx`, `Test_Results/Backend/backend-report.xlsx`, `Test_Results/Mobile/mobile-report.xlsx`
- **Security Findings:** `Test_Results/Security/web-security-findings.xlsx`, `Test_Results/Security/backend-findings.xlsx`
- **Load Test Summary:** `Test_Results/Load/load-test-summary.md`

---

## 5. GitHub Actions CI/CD

Workflows in `.github/workflows/`:

- `deploy-and-test.yml`: Builds `frontend/`, runs Web E2E + Web Security Zero-Critical gate, and deploys `frontend/dist` + HTML reports to GitHub Pages.
  > **One-time repo setup:** Go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
- `security-review.yml`: Audits backend routes/dependencies and enforces the Zero-Critical gate.
- `android-e2e.yml`: Runs mobile suite and uploads `Test_Results/Mobile/` artifacts.
- `load-test.yml`: Runs `k6` (`100 VUs / 1m`) and publishes metrics via `parseK6Summary.js`.
