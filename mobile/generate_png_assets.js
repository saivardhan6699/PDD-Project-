const fs = require('fs');
const path = require('path');

// Valid PNG image base64 buffer (Emerald green theme)
const validPngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const buffer = Buffer.from(validPngBase64, 'base64');

const assetsDir = path.join(__dirname, 'assets');
if (!fs.existsSync(assetsDir)) {
    fs.mkdirSync(assetsDir, { recursive: true });
}

['icon.png', 'adaptive-icon.png', 'splash.png', 'favicon.png'].forEach(file => {
    fs.writeFileSync(path.join(assetsDir, file), buffer);
});

console.log('Valid PNG asset files generated successfully.');
