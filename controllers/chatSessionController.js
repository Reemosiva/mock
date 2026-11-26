const { RoomServiceClient, AgentDispatchClient, AccessToken } = require('livekit-server-sdk');
const Document = require('../models/Document');
const User = require('../models/User');
const { v4: uuidv4 } = require('uuid');
const { startAgentWorker } = require('../utils/agentWorker');


// Removed system prompt - now defined in agent.ts directly

// ──────────────────────────────────────────────────────────────────────────────
// POST /api/v1/chat-session
// Body: { userId: string }
// ──────────────────────────────────────────────────────────────────────────────
exports.createChatSession = async (req, res) => {
    try {
        // Wake up the agent worker on demand (first call starts it; subsequent calls are no-ops)
        startAgentWorker();

        const userId = req.body?.userId;

        if (!userId) {
            return res.status(400).json({ error: 'userId is required in the request body' });
        }


        // 1. Fetch the user's most recent resume from the database
        // Match both field name casings that may have been used during upload
        console.log(`[chat-session] Looking up resume for userId: "${userId}"`);
        const userDoc = await Document.findOne(
            { $or: [{ userid: userId }, { userId: userId }] },
            {},
            { sort: { createdAt: -1 } }
        );

        if (!userDoc) {
            // Debug: log how many docs exist in total and what userids are stored
            const allDocs = await Document.find({}, { userid: 1, userId: 1 }).lean();
            console.log('[chat-session] All documents in DB (userid fields):', allDocs);
            return res.status(404).json({
                error: `No resume found for userId: ${userId}. Please upload a resume first.`
            });
        }

        console.log(`[chat-session] Found document: id=${userDoc._id}, userid="${userDoc.userid || userDoc.userId}"`);

        const resumeText = userDoc.text;
        console.log(`[chat-session] Extracted resumeText of length: ${resumeText?.length || 0}`);

        // 3. Create a unique room name for this session
        const roomName = `resume-session-${userId}-${uuidv4()}`;

        // 4. Initialise the LiveKit server SDK clients
        const livekitUrl  = process.env.LIVEKIT_URL;         // e.g. wss://...livekit.cloud
        const apiKey      = process.env.LIVEKIT_API_KEY;
        const apiSecret   = process.env.LIVEKIT_API_SECRET;

        if (!livekitUrl || !apiKey || !apiSecret) {
            return res.status(500).json({ error: 'LiveKit credentials are not configured on the server.' });
        }

        // RoomServiceClient expects an HTTP(S) host, not a WSS URL
        const httpHost = livekitUrl.replace(/^wss:\/\//, 'https://').replace(/^ws:\/\//, 'http://');

        const roomService = new RoomServiceClient(httpHost, apiKey, apiSecret);

        // 5. Create the LiveKit room
        await roomService.createRoom({
            name: roomName,
            emptyTimeout: 300,   // auto-close room after 5 min if empty
            maxParticipants: 2,  // user + agent
        });

        // 6. Dispatch the agent into the room.
        // Pass only the document ID — the agent fetches the resume text from MongoDB itself.
        const dispatchMetadata = JSON.stringify({ documentId: userDoc._id.toString() });
        console.log(`[chat-session] Dispatching agent with documentId: ${userDoc._id}`);
        const dispatchClient = new AgentDispatchClient(httpHost, apiKey, apiSecret);
        await dispatchClient.createDispatch(roomName, 'my-agent', { metadata: dispatchMetadata });

        // 7. Return the LiveKit console URL.
        // The console opens with autoStart=true — it creates a participant connection
        // into our pre-created room, the running agent worker picks it up via the
        // dispatch we sent above, and the interview session begins immediately.
        const chatUrl = `https://cloud.livekit.io/projects/p_/agents/console/?autoStart=true&agentName=my-agent&roomName=${encodeURIComponent(roomName)}`;

        // Increment chat session count for the user
        try {
            await User.findOneAndUpdate({ userId }, { $inc: { chatSessionCount: 1 } });
        } catch (statErr) {
            console.warn('[chat-session] Failed to update chatSessionCount:', statErr.message);
        }

        const at = new AccessToken(apiKey, apiSecret, {
            identity: `user-${userId}`,
            name: 'Candidate',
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
            success: true,
            url: chatUrl,
            roomName,
            serverUrl: livekitUrl,
            participantToken,
            token: participantToken,
        });

    } catch (error) {
        console.error('Error creating chat session:', error);
        res.status(500).json({ error: error.message || 'Internal server error' });
    }
};
