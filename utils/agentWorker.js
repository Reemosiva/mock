const { spawn } = require('child_process');
const path = require('path');

// ── Lazy singleton agent worker ───────────────────────────────────────────────
// The agent process is only started the first time startAgentWorker() is called
// (i.e. when the /chat-session endpoint is hit). Subsequent calls are no-ops.
// The process auto-restarts on crash and is killed cleanly on server exit.

let agentProcess = null;
let started = false;

function startAgentWorker() {
    if (started) return;   // already running or starting — do nothing
    started = true;

    const agentDir = path.join(__dirname, '..', 'my-agent');
    console.log('[agent-worker] /chat-session called — starting LiveKit agent worker...');

    function launch() {
        agentProcess = spawn('pnpm', ['dev'], {
            cwd: agentDir,
            shell: true,
            stdio: ['ignore', 'pipe', 'pipe'],
            detached: false,
        });

        agentProcess.stdout.on('data', (d) => process.stdout.write(`[agent] ${d}`));
        agentProcess.stderr.on('data', (d) => process.stderr.write(`[agent] ${d}`));

        agentProcess.on('exit', (code, signal) => {
            console.warn(`[agent-worker] Process exited (code=${code}, signal=${signal}). Restarting in 5 s...`);
            agentProcess = null;
            setTimeout(launch, 5000);
        });

        agentProcess.on('error', (err) => {
            console.error('[agent-worker] Failed to start:', err.message);
            started = false;   // allow retry on next endpoint call
        });
    }

    launch();
}

function stopAgentWorker() {
    if (agentProcess) {
        agentProcess.kill();
        agentProcess = null;
    }
}

module.exports = { startAgentWorker, stopAgentWorker };
