const express = require('express');
const cors = require('cors');
const connectToDatabase = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const resumeRoutes = require('./routes/resumeRoutes');
const { stopAgentWorker } = require('./utils/agentWorker');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://localhost:5176'] }));
app.use(express.json());

// Routes
app.use('/api/v1', authRoutes);
app.use('/api/v1', resumeRoutes);

// Direct token endpoint compatible with TokenSource.endpoint('/api/token')
app.all(['/api/token', '/api/v1/token'], async (req, res) => {
    try {
        const { AccessToken } = require('livekit-server-sdk');
        const apiKey = process.env.LIVEKIT_API_KEY;
        const apiSecret = process.env.LIVEKIT_API_SECRET;
        const livekitUrl = process.env.LIVEKIT_URL;

        if (!apiKey || !apiSecret || !livekitUrl) {
            return res.status(500).json({ error: 'LiveKit credentials missing on server' });
        }

        const roomName = req.body?.roomName || req.query?.roomName || `interview-${Date.now()}`;
        const identity = req.body?.participantIdentity || req.query?.participantIdentity || `user-${Date.now()}`;
        const name = req.body?.participantName || req.query?.participantName || 'Candidate';

        const at = new AccessToken(apiKey, apiSecret, {
            identity,
            name,
            ttl: 3600,
        });

        at.addGrant({
            room: roomName,
            roomJoin: true,
            canPublish: true,
            canSubscribe: true,
            canPublishData: true,
        });

        const participantToken = await at.toJwt();

        return res.json({
            serverUrl: livekitUrl,
            participantToken,
            roomName,
        });
    } catch (err) {
        console.error('Error generating token:', err);
        res.status(500).json({ error: err.message || 'Token generation failed' });
    }
});

// Connect to the database before starting the server
connectToDatabase().then(() => {
    app.listen(port, () => {
        console.log(`Server listening on port ${port}`);
        // Agent worker is NOT started here — it starts lazily on the first
        // POST /api/v1/chat-session request via chatSessionController.
    });
});

// Kill the agent worker (if running) when the server exits
process.on('SIGINT',  () => { stopAgentWorker(); process.exit(0); });
process.on('SIGTERM', () => { stopAgentWorker(); process.exit(0); });
