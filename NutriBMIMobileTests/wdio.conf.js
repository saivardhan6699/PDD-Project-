const fs = require('fs');
const path = require('path');
const { startRun, recordTest, generateReport } = require('./utils/xlsxReporter');

const resultsFile = path.join(__dirname, '.wdio-results.jsonl');

exports.config = {
    runner: 'local',
    specs: [process.env.WDIO_CI_SPEC || './tests/mega_android_1100.test.js'],
    maxInstances: 1,
    capabilities: [{
        platformName: 'Android',
        'appium:automationName': 'UiAutomator2',
        'appium:deviceName': 'Android Emulator',
        'appium:app': process.env.APK_PATH || './app-debug.apk'
    }],
    logLevel: 'warn',
    framework: 'mocha',
    mochaOpts: { ui: 'bdd', timeout: 60000 },
    onPrepare() {
        if (fs.existsSync(resultsFile)) fs.unlinkSync(resultsFile);
        startRun();
    },
    afterTest(test, context, { error, duration, passed }) {
        const line = JSON.stringify({
            category: test.parent || 'Mobile',
            title: test.title,
            status: passed ? 'Passed' : 'Failed',
            durationMs: duration || 0,
            error: error ? error.message : ''
        });
        fs.appendFileSync(resultsFile, line + '\n', 'utf8');
    },
    async onComplete() {
        startRun();
        if (fs.existsSync(resultsFile)) {
            const lines = fs.readFileSync(resultsFile, 'utf8').trim().split('\n').filter(Boolean);
            for (const l of lines) recordTest(JSON.parse(l));
        } else {
            recordTest({
                category: 'Setup',
                title: 'Appium Runner Initialization',
                status: 'Failed',
                durationMs: 10,
                error: 'No test results recorded'
            });
        }
        const outPath = path.resolve(__dirname, '../Test_Results/Mobile/mobile-report.xlsx');
        await generateReport(outPath);
    }
};
