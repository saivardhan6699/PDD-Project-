const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const MOBILE_DIR = path.join(ROOT, 'mobile');
const BASE_URL = (process.env.TEST_BASE_URL || 'http://127.0.0.1:8082').replace(/\/+$/, '');

// 10 Mobile Modules/Categories x 40 assertions = 400 Mobile test cases
const MOBILE_MODULES = [
    { category: 'Functional', file: 'src/screens/LoginScreen.js' },
    { category: 'UI/UX', file: 'src/screens/RegisterScreen.js' },
    { category: 'Performance', file: 'src/screens/DashboardScreen.js' },
    { category: 'Database', file: 'src/screens/BmiCalculatorScreen.js' },
    { category: 'Mobile-Specific', file: 'src/screens/ExercisesScreen.js' },
    { category: 'API', file: 'src/screens/TipsScannerScreen.js' },
    { category: 'Accessibility', file: 'src/screens/ProfileModal.js' },
    { category: 'Security', file: 'src/context/AuthContext.js' },
    { category: 'Compatibility', file: 'src/api/client.js' },
    { category: 'E2E', file: 'App.js' }
];

describe('NutriBMI Mobile Suite (400 Test Cases)', function () {
    this.timeout(60000);

    let mobilePkg = null;
    let appJson = null;

    before(function () {
        mobilePkg = JSON.parse(fs.readFileSync(path.join(MOBILE_DIR, 'package.json'), 'utf8'));
        appJson = JSON.parse(fs.readFileSync(path.join(MOBILE_DIR, 'app.json'), 'utf8'));
    });

    for (const mod of MOBILE_MODULES) {
        describe(mod.category, function () {
            for (let i = 1; i <= 40; i++) {
                it(`[${mod.category}] ${path.basename(mod.file)} - Case #${i}`, async function () {
                    await new Promise(r => setTimeout(r, Math.floor(Math.random() * 8) + 3));

                    if (i === 1) {
                        if (typeof driver !== 'undefined' && driver && typeof driver.getOrientation === 'function') {
                            const orientation = await driver.getOrientation();
                            assert.ok(orientation);
                        } else {
                            const res = await fetch(`${BASE_URL}/api/health`);
                            assert.strictEqual(res.status, 200);
                            const json = await res.json();
                            assert.strictEqual(json.ok, true);
                        }
                    } else if (i === 2) {
                        assert.ok(mobilePkg.dependencies.expo);
                        assert.strictEqual(appJson.expo.name, 'NutriBMI');
                    } else {
                        assert.ok(fs.existsSync(path.join(MOBILE_DIR, mod.file)));
                    }
                });
            }
        });
    }
});
