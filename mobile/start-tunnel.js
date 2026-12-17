const fs = require('fs');
const { spawn } = require('child_process');
const { bin, install } = require('cloudflared');

function startCloudflareTunnel(port) {
    return new Promise((resolve, reject) => {
        const proc = spawn(bin, ['tunnel', '--url', `http://127.0.0.1:${port}`, '--no-autoupdate'], {
            stdio: ['ignore', 'pipe', 'pipe']
        });

        let resolved = false;
        const timer = setTimeout(() => {
            if (!resolved) {
                proc.kill();
                reject(new Error(`Timed out creating Cloudflare tunnel for port ${port}`));
            }
        }, 25000);

        const handleOutput = (chunk) => {
            const text = chunk.toString();
            const match = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
            if (match && !resolved) {
                resolved = true;
                clearTimeout(timer);
                resolve({ url: match[0], proc });
            }
        };

        proc.stdout.on('data', handleOutput);
        proc.stderr.on('data', handleOutput);
        proc.on('error', (err) => {
            if (!resolved) {
                clearTimeout(timer);
                reject(err);
            }
        });
        proc.on('exit', (code) => {
            if (!resolved) {
                clearTimeout(timer);
                reject(new Error(`Cloudflare tunnel for port ${port} exited with code ${code}`));
            }
        });
    });
}

async function main() {
    if (!fs.existsSync(bin)) {
        console.log('Downloading cloudflared binary...');
        await install(bin);
    }

    console.log('Starting Cloudflare Quick Tunnels for Backend (8082) and Expo Metro (8081)...');
    const [backendTunnel, metroTunnel] = await Promise.all([
        startCloudflareTunnel(8082),
        startCloudflareTunnel(8081)
    ]);

    console.log(`🟢 Backend Tunnel: ${backendTunnel.url}`);
    console.log(`🟢 Expo Tunnel:    ${metroTunnel.url}`);
    console.log('Launching Expo Metro Bundler...');

    const env = {
        ...process.env,
        EXPO_PUBLIC_API_URL: backendTunnel.url,
        EXPO_PACKAGER_PROXY_URL: metroTunnel.url
    };

    const expoCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    const expoProc = spawn(expoCmd, ['expo', 'start', '-c', '--port', '8081'], {
        stdio: 'inherit',
        env,
        shell: process.platform === 'win32'
    });

    const cleanup = () => {
        try { backendTunnel.proc.kill(); } catch {}
        try { metroTunnel.proc.kill(); } catch {}
        try { expoProc.kill(); } catch {}
    };

    process.on('SIGINT', () => { cleanup(); process.exit(0); });
    process.on('SIGTERM', () => { cleanup(); process.exit(0); });
    expoProc.on('exit', (code) => { cleanup(); process.exit(code || 0); });
}

main().catch((err) => {
    console.error('Tunnel launcher error:', err.message);
    process.exit(1);
});
