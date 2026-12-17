const fs = require('fs');
const path = require('path');

function getMetricValue(metricObj, key) {
    if (!metricObj || typeof metricObj !== 'object') return 0;
    if (metricObj.values && metricObj.values[key] !== undefined) {
        return Number(metricObj.values[key]) || 0;
    }
    if (metricObj[key] !== undefined) {
        return Number(metricObj[key]) || 0;
    }
    return 0;
}

function main() {
    const summaryPath = process.argv[2] || path.resolve(__dirname, '../../summary.json');
    if (!fs.existsSync(summaryPath)) {
        throw new Error(`Summary JSON not found at ${summaryPath}`);
    }

    const data = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
    const metrics = data.metrics || {};

    const rps = getMetricValue(metrics.http_reqs, 'rate');
    const totalReqs = getMetricValue(metrics.http_reqs, 'count');
    const avgMs = getMetricValue(metrics.http_req_duration, 'avg');
    const minMs = getMetricValue(metrics.http_req_duration, 'min');
    const maxMs = getMetricValue(metrics.http_req_duration, 'max');
    const p95Ms = getMetricValue(metrics.http_req_duration, 'p(95)');
    const failRate = getMetricValue(metrics.http_req_failed, 'rate') * 100;
    const checksRate = getMetricValue(metrics.checks, 'rate') * 100;

    const md = `# NutriBMI API Baseline Load Test Summary (100 VUs / 1m)

| Metric | Measured Value |
|---|---|
| **Throughput (RPS)** | ${rps.toFixed(2)} req/sec |
| **Total Requests** | ${Math.round(totalReqs)} |
| **Average Latency** | ${avgMs.toFixed(2)} ms |
| **Min Latency** | ${minMs.toFixed(2)} ms |
| **Max Latency** | ${maxMs.toFixed(2)} ms |
| **p95 Latency** | ${p95Ms.toFixed(2)} ms |
| **Failure Rate** | ${failRate.toFixed(2)}% |
| **Checks Pass Rate** | ${checksRate.toFixed(2)}% |
`;

    const outMdPath = path.resolve(__dirname, '../../Test_Results/Load/load-test-summary.md');
    fs.mkdirSync(path.dirname(outMdPath), { recursive: true });
    fs.writeFileSync(outMdPath, md, 'utf8');

    if (process.env.GITHUB_STEP_SUMMARY) {
        fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '\n' + md + '\n', 'utf8');
    }

    console.log(md);
}

main();
