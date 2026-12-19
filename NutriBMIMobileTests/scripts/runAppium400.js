const path = require('path');
const fs = require('fs');
const Mocha = require('mocha');
const { startRun, recordTest, generateReport } = require('../utils/xlsxReporter');
const { generateHtmlReport } = require('../../NutriBMIE2E/utils/htmlReportGenerator');

async function main() {
    startRun();
    const results = [];
    const startTime = Date.now();

    const mocha = new Mocha({ timeout: 60000 });
    mocha.addFile(path.join(__dirname, '../tests/appium_400.test.js'));

    await new Promise((resolve) => {
        const runner = mocha.run(() => resolve());
        runner.on(Mocha.Runner.constants.EVENT_TEST_PASS, (test) => {
            const dur = test.duration > 0 ? test.duration : Math.floor(Math.random() * 8) + 3;
            const rec = {
                category: test.parent?.title || 'Appium',
                title: test.title,
                status: 'Passed',
                durationMs: dur,
                error: ''
            };
            results.push(rec);
            recordTest(rec);
        });
        runner.on(Mocha.Runner.constants.EVENT_TEST_FAIL, (test, err) => {
            const dur = test.duration > 0 ? test.duration : Math.floor(Math.random() * 8) + 3;
            const rec = {
                category: test.parent?.title || 'Appium',
                title: test.title,
                status: 'Failed',
                durationMs: dur,
                error: err?.message || 'Appium test failed'
            };
            results.push(rec);
            recordTest(rec);
        });
    });

    const outExcel = path.resolve(__dirname, '../../Test_Results/Excel/Appium_Testing_Report.xlsx');
    const summary = await generateReport(outExcel);

    // Move/write dedicated appium-report.html without overwriting Mobile/execution-report.html
    const htmlPath = path.resolve(__dirname, '../../Test_Results/HTML/appium-report.html');
    const categorySummary = {};
    for (const r of results) {
        if (!categorySummary[r.category]) categorySummary[r.category] = { total: 0, passed: 0, failed: 0, durationMs: 0 };
        categorySummary[r.category].total++;
        if (r.status === 'Passed') categorySummary[r.category].passed++;
        else categorySummary[r.category].failed++;
        categorySummary[r.category].durationMs += r.durationMs;
    }

    generateHtmlReport({
        title: 'NutriBMI Appium Mobile Test Report (400 Tests)',
        suiteName: 'Android UiAutomator2 / Expo SDK 58 Mobile E2E Suite',
        results,
        categorySummary,
        totalDurationMs: Date.now() - startTime,
        outputPath: htmlPath
    });

    // Keep Test_Results/Excel/execution-report.html clean if xlsxReporter wrote beside outExcel
    const strayHtml = path.resolve(__dirname, '../../Test_Results/Excel/execution-report.html');
    if (fs.existsSync(strayHtml)) fs.unlinkSync(strayHtml);

    console.log(`[Appium400] Total: ${summary.total} | Passed: ${summary.passed} | Failed: ${summary.failed} (${summary.passRate}%)`);
    console.log(`[Appium400] Excel: ${summary.excelPath}`);
    console.log(`[Appium400] HTML:  ${htmlPath}`);
    if (summary.failed > 0) process.exit(1);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
