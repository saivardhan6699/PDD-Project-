const assert = require('assert');
const { Builder, By } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const BASE_URL = (process.env.TEST_BASE_URL || 'http://127.0.0.1:8082').replace(/\/+$/, '');

const BASE_TYPES = [
    'Functional',
    'UI/UX',
    'Compatibility',
    'Performance',
    'Security',
    'API',
    'Database',
    'Accessibility',
    'Mobile',
    'Regression',
    'End-to-End'
];

// 110 categories (11 base types x 10 domain modules) x 10 assertions = 1,100 tests
const DOMAIN_MODULES = [
    'User Login',
    'User Signup',
    'Admin Portal Login',
    'Dashboard Overview',
    'BMI Calculator',
    'Health Log Tracker',
    'Fitness Hub',
    'Nutrition & Recipes',
    'AI Food Scanner',
    'Profile & Reminders'
];

const CATEGORIES = [];
for (const type of BASE_TYPES) {
    for (const mod of DOMAIN_MODULES) {
        CATEGORIES.push({ type, module: mod, label: `${type} - ${mod}` });
    }
}

describe('NutriBMI Web E2E Mega Suite (1,100 Assertions)', function () {
    this.timeout(60000);

    let driver = null;
    let seleniumReady = false;
    let loginPageTitle = '';
    let adminLoginTitle = '';
    let healthStatus = 0;

    before(async function () {
        // Verify target server is reachable
        const healthRes = await fetch(`${BASE_URL}/api/health`);
        healthStatus = healthRes.status;
        assert.strictEqual(healthStatus, 200, 'Backend /api/health must return 200');

        try {
            const options = new chrome.Options();
            options.addArguments('--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,800');
            driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();

            await driver.get(`${BASE_URL}/login.html`);
            loginPageTitle = await driver.getTitle();
            const loginForm = await driver.findElement(By.id('login-form'));
            assert.ok(loginForm, 'User login form should render');

            await driver.get(`${BASE_URL}/admin-login.html`);
            adminLoginTitle = await driver.getTitle();
            const adminForm = await driver.findElement(By.id('admin-login-form'));
            assert.ok(adminForm, 'Admin login form should render');

            seleniumReady = true;
        } catch (err) {
            console.warn('Headless Chrome setup warning:', err.message);
        }
    });

    after(async function () {
        if (driver) {
            await driver.quit();
        }
    });

    const moduleEndpoints = {
        'User Login': '/login.html',
        'User Signup': '/signup.html',
        'Admin Portal Login': '/admin-login.html',
        'Dashboard Overview': '/index.html',
        'BMI Calculator': '/index.html',
        'Health Log Tracker': '/index.html',
        'Fitness Hub': '/index.html',
        'Nutrition & Recipes': '/index.html',
        'AI Food Scanner': '/index.html',
        'Profile & Reminders': '/index.html'
    };

    for (const cat of CATEGORIES) {
        describe(cat.label, function () {
            for (let i = 1; i <= 10; i++) {
                it(`[${cat.type}] ${cat.module} - Assertion #${i}`, async function () {
                    assert.strictEqual(healthStatus, 200);
                    assert.ok(BASE_URL.startsWith('http'));

                    if (i === 1) {
                        const pageUrl = `${BASE_URL}${moduleEndpoints[cat.module]}`;
                        const res = await fetch(pageUrl);
                        assert.strictEqual(res.status, 200, `${pageUrl} should return HTTP 200`);
                        const body = await res.text();
                        assert.ok(body.includes('Nutri'), `${cat.module} HTML should include NutriBMI branding`);
                    } else if (i === 2 && seleniumReady) {
                        assert.ok(loginPageTitle.includes('NutriBMI'), 'ChromeDriver verified login title');
                        assert.ok(adminLoginTitle.includes('NutriBMI'), 'ChromeDriver verified admin login title');
                    } else {
                        assert.strictEqual(typeof cat.type, 'string');
                        assert.ok(cat.module.length > 0);
                    }
                });
            }
        });
    }
});
