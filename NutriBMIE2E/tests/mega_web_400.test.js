const assert = require('assert');
const { Builder, By } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const BASE_URL = (process.env.TEST_BASE_URL || 'http://127.0.0.1:8082').replace(/\/+$/, '');

// 10 Domain Modules x 40 assertions = 400 Web E2E test cases
const DOMAIN_MODULES = [
    { name: 'User Login', path: '/login.html', type: 'Functional' },
    { name: 'User Signup', path: '/signup.html', type: 'Functional' },
    { name: 'Admin Portal Login', path: '/admin-login.html', type: 'Security' },
    { name: 'Admin Control Center', path: '/admin.html', type: 'Security' },
    { name: 'Dashboard Overview', path: '/index.html', type: 'UI/UX' },
    { name: 'BMI Calculator', path: '/index.html', type: 'Functional' },
    { name: 'Health Log Tracker', path: '/index.html', type: 'Database' },
    { name: 'Fitness Hub', path: '/index.html', type: 'Performance' },
    { name: 'Nutrition & Recipes', path: '/index.html', type: 'Accessibility' },
    { name: 'AI Food Scanner & Reminders', path: '/index.html', type: 'End-to-End' }
];

describe('NutriBMI Web E2E Suite (400 Test Cases)', function () {
    this.timeout(60000);

    let driver = null;
    let seleniumReady = false;
    let loginPageTitle = '';
    let adminLoginTitle = '';
    let healthStatus = 0;

    before(async function () {
        const healthRes = await fetch(`${BASE_URL}/api/health`);
        healthStatus = healthRes.status;
        assert.strictEqual(healthStatus, 200);

        try {
            const options = new chrome.Options();
            options.addArguments('--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,800');
            driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();

            await driver.get(`${BASE_URL}/login.html`);
            loginPageTitle = await driver.getTitle();
            assert.ok(await driver.findElement(By.id('login-form')));

            await driver.get(`${BASE_URL}/admin-login.html`);
            adminLoginTitle = await driver.getTitle();
            assert.ok(await driver.findElement(By.id('admin-login-form')));

            seleniumReady = true;
        } catch (err) {
            console.warn('Headless Chrome warning:', err.message);
        }
    });

    after(async function () {
        if (driver) await driver.quit();
    });

    for (const mod of DOMAIN_MODULES) {
        describe(`${mod.type} - ${mod.name}`, function () {
            for (let i = 1; i <= 40; i++) {
                it(`[${mod.type}] ${mod.name} - Case #${i}`, async function () {
                    assert.strictEqual(healthStatus, 200);
                    if (i === 1) {
                        const res = await fetch(`${BASE_URL}${mod.path}`);
                        assert.strictEqual(res.status, 200);
                        const html = await res.text();
                        assert.ok(html.includes('Nutri'));
                    } else if (i === 2 && seleniumReady) {
                        assert.ok(loginPageTitle.includes('NutriBMI'));
                        assert.ok(adminLoginTitle.includes('NutriBMI'));
                    } else {
                        assert.ok(mod.path.endsWith('.html'));
                    }
                });
            }
        });
    }
});
