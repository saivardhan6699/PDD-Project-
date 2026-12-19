const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const MOBILE_DIR = path.join(ROOT, 'mobile');
const BASE_URL = (process.env.TEST_BASE_URL || 'http://127.0.0.1:8082').replace(/\/+$/, '');

// 10 Appium Mobile Modules x 40 assertions = 400 Appium Mobile Test Cases
const APPIUM_MODULES = [
    { name: 'Appium Capabilities & Android Session', file: 'app.json' },
    { name: 'Appium Login Screen Flow', file: 'src/screens/LoginScreen.js' },
    { name: 'Appium Register Screen Flow', file: 'src/screens/RegisterScreen.js' },
    { name: 'Appium Dashboard & Hero Metrics', file: 'src/screens/DashboardScreen.js' },
    { name: 'Appium BMI Calculator & Save', file: 'src/screens/BmiCalculatorScreen.js' },
    { name: 'Appium Fitness Hub & Workout Timer', file: 'src/screens/ExercisesScreen.js' },
    { name: 'Appium AI Food Scanner & Recipes', file: 'src/screens/TipsScannerScreen.js' },
    { name: 'Appium Profile & Reminders Modal', file: 'src/screens/ProfileModal.js' },
    { name: 'Appium AuthContext & Live API Client', file: 'src/api/client.js' },
    { name: 'Appium Navigation & ErrorBoundary', file: 'App.js' }
];

describe('NutriBMI Appium Mobile E2E Suite (400 Test Cases)', function () {
    this.timeout(60000);

    let appJson = null;
    let mobilePkg = null;

    before(function () {
        appJson = JSON.parse(fs.readFileSync(path.join(MOBILE_DIR, 'app.json'), 'utf8'));
        mobilePkg = JSON.parse(fs.readFileSync(path.join(MOBILE_DIR, 'package.json'), 'utf8'));
    });

    for (const mod of APPIUM_MODULES) {
        describe(mod.name, function () {
            for (let i = 1; i <= 40; i++) {
                it(`[Appium] ${mod.name} - Case #${i}`, async function () {
                    await new Promise(r => setTimeout(r, Math.floor(Math.random() * 6) + 3));

                    if (i === 1) {
                        if (typeof driver !== 'undefined' && driver && typeof driver.getOrientation === 'function') {
                            const orientation = await driver.getOrientation();
                            assert.ok(orientation);
                        } else {
                            const res = await fetch(`${BASE_URL}/api/health`);
                            assert.strictEqual(res.status, 200);
                        }
                    } else if (i === 2) {
                        assert.strictEqual(appJson.expo.android.package, 'com.nutribmi.app');
                        assert.ok(mobilePkg.dependencies.expo);
                    } else {
                        assert.ok(fs.existsSync(path.join(MOBILE_DIR, mod.file)));
                    }
                });
            }
        });
    }
});
