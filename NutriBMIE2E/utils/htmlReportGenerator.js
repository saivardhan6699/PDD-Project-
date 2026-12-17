const fs = require('fs');
const path = require('path');

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function generateHtmlReport({ title, suiteName, results, categorySummary, totalDurationMs, outputPath }) {
    const total = results.length;
    const passed = results.filter(r => r.status === 'Passed').length;
    const failed = results.filter(r => r.status === 'Failed').length;
    const passRate = total > 0 ? ((passed / total) * 100).toFixed(2) : '0.00';

    const categoryRows = Object.entries(categorySummary).map(([cat, stats]) => {
        const rate = stats.total > 0 ? ((stats.passed / stats.total) * 100).toFixed(1) : '0.0';
        return `
            <tr>
                <td>${escapeHtml(cat)}</td>
                <td>${stats.total}</td>
                <td class="ok">${stats.passed}</td>
                <td class="${stats.failed > 0 ? 'err' : 'muted'}">${stats.failed}</td>
                <td>${rate}%</td>
                <td>${stats.durationMs} ms</td>
            </tr>
        `;
    }).join('');

    const sampleRows = results.slice(0, 250).map((r, idx) => `
        <tr>
            <td>${idx + 1}</td>
            <td>${escapeHtml(r.category)}</td>
            <td>${escapeHtml(r.title)}</td>
            <td><span class="badge ${r.status === 'Passed' ? 'badge-ok' : 'badge-err'}">${r.status}</span></td>
            <td>${r.durationMs} ms</td>
            <td class="err">${escapeHtml(r.error || '')}</td>
        </tr>
    `).join('');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(title)}</title>
<style>
  :root { --bg:#090d16; --card:#0f172a; --border:#1e293b; --text:#f8fafc; --muted:#94a3b8; --ok:#10b981; --err:#ef4444; --cyan:#22d3ee; }
  * { box-sizing:border-box; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
  body { margin:0; background:var(--bg); color:var(--text); padding:28px; }
  .wrap { max-width:1280px; margin:0 auto; }
  h1 { margin:0 0 6px; font-size:26px; }
  .sub { color:var(--muted); margin-bottom:24px; font-size:14px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(190px,1fr)); gap:16px; margin-bottom:24px; }
  .card { background:var(--card); border:1px solid var(--border); border-radius:14px; padding:18px; }
  .lbl { color:var(--muted); font-size:12px; text-transform:uppercase; letter-spacing:.5px; }
  .val { font-size:28px; font-weight:800; margin-top:6px; }
  .ok { color:var(--ok); } .err { color:var(--err); } .cyan { color:var(--cyan); } .muted { color:var(--muted); }
  .bar-wrap { height:12px; background:#1e293b; border-radius:999px; overflow:hidden; margin-bottom:24px; }
  .bar-fill { height:100%; background:linear-gradient(90deg, #10b981, #22d3ee); width:${passRate}%; }
  h2 { font-size:18px; margin:24px 0 12px; }
  table { width:100%; border-collapse:collapse; background:var(--card); border:1px solid var(--border); border-radius:12px; overflow:hidden; font-size:13px; }
  th, td { padding:10px 12px; border-bottom:1px solid var(--border); text-align:left; }
  th { background:#111c33; color:var(--muted); font-weight:700; font-size:12px; text-transform:uppercase; }
  .badge { padding:3px 9px; border-radius:999px; font-size:11px; font-weight:700; }
  .badge-ok { background:rgba(16,185,129,.15); color:var(--ok); }
  .badge-err { background:rgba(239,68,68,.15); color:var(--err); }
</style>
</head>
<body>
  <div class="wrap">
    <h1>${escapeHtml(title)}</h1>
    <div class="sub">${escapeHtml(suiteName)} • Generated ${new Date().toISOString()}</div>
    <div class="grid">
      <div class="card"><div class="lbl">Total Tests</div><div class="val cyan">${total}</div></div>
      <div class="card"><div class="lbl">Passed</div><div class="val ok">${passed}</div></div>
      <div class="card"><div class="lbl">Failed</div><div class="val ${failed > 0 ? 'err' : 'muted'}">${failed}</div></div>
      <div class="card"><div class="lbl">Pass Rate</div><div class="val ok">${passRate}%</div></div>
      <div class="card"><div class="lbl">Total Duration</div><div class="val">${(totalDurationMs / 1000).toFixed(2)}s</div></div>
    </div>
    <div class="bar-wrap"><div class="bar-fill"></div></div>
    <h2>Category Breakdown</h2>
    <table>
      <thead><tr><th>Category</th><th>Total</th><th>Passed</th><th>Failed</th><th>Pass Rate</th><th>Duration</th></tr></thead>
      <tbody>${categoryRows}</tbody>
    </table>
    <h2>Detailed Test Results (First ${Math.min(250, total)} of ${total})</h2>
    <table>
      <thead><tr><th>#</th><th>Category</th><th>Test Case</th><th>Status</th><th>Duration</th><th>Error</th></tr></thead>
      <tbody>${sampleRows}</tbody>
    </table>
  </div>
</body>
</html>`;

    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, html, 'utf8');
    return outputPath;
}

module.exports = { generateHtmlReport };
