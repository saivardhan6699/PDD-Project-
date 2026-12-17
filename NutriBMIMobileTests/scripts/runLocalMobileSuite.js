const path = require('path');
const Mocha = require('mocha');
const { startRun, recordTest, generateReport } = require('../utils/xlsxReporter');

async function main() {
    startRun();

    const mocha = new Mocha({ timeout: 60000 });
    mocha.addFile(path.join(__dirname, '../tests/mega_android_1100.test.js'));

    await new Promise((resolve) => {
        const runner = mocha.run(() => resolve());

        runner.on(Mocha.Runner.constants.EVENT_TEST_PASS, (test) => {
            recordTest({
                category: test.parent?.title || 'General',
                title: test.title,
                status: 'Passed',
                durationMs: test.duration || 0
            });
        });

        runner.on(Mocha.Runner.constants.EVENT_TEST_FAIL, (test, err) => {
            recordTest({
                category: test.parent?.title || 'General',
                title: test.title,
                status: 'Failed',
                durationMs: test.duration || 0,
                error: err?.message || 'Test failed'
            });
        });
    });

    const outExcel = path.resolve(__dirname, '../../Test_Results/Mobile/mobile-report.xlsx');
    const summary = await generateReport(outExcel);
    console.log(`[MobileSuite] Total: ${summary.total} | Passed: ${summary.passed} | Failed: ${summary.failed} (${summary.passRate}%)`);
    console.log(`[MobileSuite] Excel: ${summary.excelPath}`);
    console.log(`[MobileSuite] HTML:  ${summary.htmlPath}`);

    if (summary.failed > 0) process.exit(1);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
