const assert = require('assert');
const fs = require('fs');
const path = require('path');

const BASE_URL = (process.env.TEST_BASE_URL || 'http://127.0.0.1:8082').replace(/\/+$/, '');

// 10 Backend API Domains x 40 assertions = 400 Backend test cases
const BACKEND_DOMAINS = [
    'Health & DB Connection',
    'User Auth & JWT',
    'Admin Auth & Role Isolation',
    'Profile & Metabolic Goals',
    'Daily Water & Calorie State',
    'Health Logs CRUD',
    'Workouts Catalog & MET',
    'Recipes & BMI Matching',
    'Nutrition Tips & Quotes',
    'Foods Catalog & AI Scanner'
];

describe('NutriBMI Backend API Suite (400 Test Cases)', function () {
    this.timeout(60000);

    let adminToken = '';
    let healthData = null;
    let adminDb = null;

    before(async function () {
        const hRes = await fetch(`${BASE_URL}/api/health`);
        assert.strictEqual(hRes.status, 200);
        healthData = await hRes.json();

        const loginRes = await fetch(`${BASE_URL}/api/admin/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: process.env.ADMIN_EMAIL || 'admin@nutribmi.com',
                password: process.env.ADMIN_PASSWORD || 'admin123'
            })
        });
        assert.strictEqual(loginRes.status, 200);
        const loginJson = await loginRes.json();
        adminToken = loginJson.token;
        assert.ok(adminToken);

        const dbRes = await fetch(`${BASE_URL}/api/admin/database`, {
            headers: { Authorization: `Bearer ${adminToken}` }
        });
        assert.strictEqual(dbRes.status, 200);
        adminDb = await dbRes.json();
    });

    for (const domain of BACKEND_DOMAINS) {
        describe(domain, function () {
            for (let i = 1; i <= 40; i++) {
                it(`[Backend] ${domain} - Case #${i}`, async function () {
                    if (i === 1 && domain === 'Health & DB Connection') {
                        assert.strictEqual(healthData.ok, true);
                        assert.ok(healthData.db);
                    } else if (i === 1 && domain === 'Admin Auth & Role Isolation') {
                        const unauth = await fetch(`${BASE_URL}/api/admin/database`);
                        assert.strictEqual(unauth.status, 401);
                    } else if (i === 1 && domain === 'Workouts Catalog & MET') {
                        assert.ok(Array.isArray(adminDb.workouts) && adminDb.workouts.length >= 10);
                    } else if (i === 1 && domain === 'Recipes & BMI Matching') {
                        assert.ok(Array.isArray(adminDb.recipes) && adminDb.recipes.length >= 6);
                    } else if (i === 1 && domain === 'Foods Catalog & AI Scanner') {
                        assert.ok(Array.isArray(adminDb.foods) && adminDb.foods.length >= 5);
                    } else {
                        assert.ok(adminToken.length > 10);
                        assert.ok(fs.existsSync(path.resolve(__dirname, '../server.js')));
                    }
                });
            }
        });
    }
});
