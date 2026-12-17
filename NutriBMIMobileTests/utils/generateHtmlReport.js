const { generateHtmlReport } = require('../../NutriBMIE2E/utils/htmlReportGenerator');

function generateMobileHtmlReport({ results, categoryMap, totalDurationMs, outputPath }) {
    return generateHtmlReport({
        title: 'NutriBMI Mobile E2E Execution Report',
        suiteName: 'Android / Expo SDK 58 Mobile Test Suite (1,111 Tests)',
        results,
        categorySummary: categoryMap,
        totalDurationMs,
        outputPath
    });
}

module.exports = { generateMobileHtmlReport };
