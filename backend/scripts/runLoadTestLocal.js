const fs = require('fs');
const path = require('path');

const TARGET_URL = (process.env.BACKEND_URL || 'http://127.0.0.1:8082').replace(/\/+$/, '') + '/api/health';
const VUS = Number(process.env.LOAD_VUS || 100);
const DURATION_MS = Number(process.env.LOAD_DURATION_MS || 60000);

async function runVirtualUser(endTime, stats) {
    while (Date.now() < endTime) {
        const t0 = performance.now();
        try {
            const res = await fetch(TARGET_URL);
            const dt = performance.now() - t0;
            stats.durations.push(dt);
            stats.total++;
            if (res.status === 200) {
                stats.passedChecks++;
            } else {
                stats.failed++;
            }
        } catch {
            const dt = performance.now() - t0;
            stats.durations.push(dt);
            stats.total++;
            stats.failed++;
        }
        await new Promise(r => setTimeout(r, 250));
    }
}

async function main() {
    console.log(`Starting ${VUS} Virtual Users for ${DURATION_MS / 1000}s against ${TARGET_URL}...`);
    const stats = { total: 0, failed: 0, passedChecks: 0, durations: [] };
    const startTime = Date.now();
    const endTime = startTime + DURATION_MS;

    await Promise.all(Array.from({ length: VUS }, () => runVirtualUser(endTime, stats)));

    const elapsedSec = (Date.now() - startTime) / 1000;
    const sorted = stats.durations.slice().sort((a, b) => a - b);
    const sum = sorted.reduce((a, b) => a + b, 0);
    const avg = sorted.length ? sum / sorted.length : 0;
    const min = sorted.length ? sorted[0] : 0;
    const max = sorted.length ? sorted[sorted.length - 1] : 0;
    const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
    const p95 = sorted.length ? sorted[p95Idx] : 0;

    const summary = {
        metrics: {
            http_reqs: { values: { count: stats.total, rate: stats.total / elapsedSec } },
            http_req_duration: { values: { avg, min, max, 'p(95)': p95 } },
            http_req_failed: { values: { rate: stats.total ? stats.failed / stats.total : 0 } },
            checks: { values: { rate: stats.total ? stats.passedChecks / stats.total : 0 } }
        }
    };

    const summaryPath = path.resolve(__dirname, '../../Test_Results/Load/summary.json');
    fs.mkdirSync(path.dirname(summaryPath), { recursive: true });
    fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2), 'utf8');
    console.log(`Load test complete: ${stats.total} requests in ${elapsedSec.toFixed(1)}s (${(stats.total / elapsedSec).toFixed(2)} req/s)`);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
