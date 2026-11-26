const fs = require('fs');
const path = require('path');
const { processFile } = require('../utils/fileParser');
const { sendChatQuery } = require('../utils/chatService');
const Document = require('../models/Document');
const User = require('../models/User');

const UPLOAD_ROOT = path.join(__dirname, '..', 'uploads');

function latestResumeQuery(userId) {
    return Document.findOne(
        { $or: [{ userid: userId }, { userId }] },
        {},
        { sort: { createdAt: -1 } }
    );
}

function safeFilename(name) {
    return path.basename(name || 'resume').replace(/[^\w.\-() ]+/g, '_');
}

function persistUpload(userId, file) {
    const dir = path.join(UPLOAD_ROOT, String(userId));
    fs.mkdirSync(dir, { recursive: true });
    const dest = path.join(dir, `${Date.now()}-${safeFilename(file.originalname)}`);
    fs.renameSync(file.path, dest);
    return dest;
}

function numericScores(evaluation) {
    return Object.entries(evaluation || {})
        .filter(([key, value]) => /_score$/.test(key) && Number.isFinite(Number(value)))
        .map(([, value]) => Number(value));
}

function overallScore(evaluation) {
    if (Number.isFinite(Number(evaluation?.overall_score))) {
        return Math.round(Number(evaluation.overall_score));
    }
    const scores = numericScores(evaluation);
    if (!scores.length) return null;
    return Math.round(scores.reduce((sum, n) => sum + n, 0) / scores.length);
}

// ── POST /upload-resume ──────────────────────────────────────────────────────
exports.uploadResume = async (req, res) => {
    try {
        const { userId } = req.body;
        const file = req.file;

        if (!userId) {
            return res.status(400).json({ error: 'userId is required in the request body' });
        }

        if (!file) {
            return res.status(400).json({ error: 'file is required in the request' });
        }

        const extractedText = await processFile(file.path, file.originalname);

        if (extractedText === null) {
            return res.status(500).json({ success: false, error: 'Failed to extract text from file or unsupported file type' });
        }

        let filepath;
        try {
            filepath = persistUpload(userId, file);
        } catch (moveError) {
            console.error('Failed to persist resume file:', moveError);
            filepath = file.path;
        }

        const newDocument = new Document({
            userid: userId,
            filename: file.originalname,
            filetype: file.mimetype,
            text: extractedText,
            filepath,
        });
        await newDocument.save();

        res.json({
            success: true,
            message: 'Document uploaded successfully',
            filename: file.originalname,
            uploadedAt: newDocument.createdAt,
        });
    } catch (error) {
        console.error('Error handling upload:', error);
        res.status(500).json({ error: error.message || 'Internal server error' });
    }
};

// ── GET /resume/:userId ──────────────────────────────────────────────────────
exports.getResume = async (req, res) => {
    try {
        const { userId } = req.params;
        if (!userId) {
            return res.status(400).json({ error: 'userId is required' });
        }

        const userDoc = await latestResumeQuery(userId);
        if (!userDoc) {
            return res.status(404).json({ error: 'No resume found. Please upload one first.' });
        }

        const hasFile = Boolean(userDoc.filepath && fs.existsSync(userDoc.filepath));
        res.json({
            filename: userDoc.filename,
            filetype: userDoc.filetype,
            uploadedAt: userDoc.createdAt,
            text: userDoc.text,
            hasFile,
        });
    } catch (error) {
        console.error('Error fetching resume:', error);
        res.status(500).json({ error: error.message || 'Internal server error' });
    }
};

// ── GET /download-resume/:userId ─────────────────────────────────────────────
exports.downloadResume = async (req, res) => {
    try {
        const { userId } = req.params;
        if (!userId) {
            return res.status(400).json({ error: 'userId is required' });
        }

        const userDoc = await latestResumeQuery(userId);
        if (!userDoc) {
            return res.status(404).json({ error: 'No resume found. Please upload one first.' });
        }

        if (userDoc.filepath && fs.existsSync(userDoc.filepath)) {
            return res.download(userDoc.filepath, userDoc.filename);
        }

        // Fall back to plain-text download of extracted content
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.setHeader(
            'Content-Disposition',
            `attachment; filename="${safeFilename(userDoc.filename).replace(/\.[^.]+$/, '')}.txt"`
        );
        res.send(userDoc.text);
    } catch (error) {
        console.error('Error downloading resume:', error);
        res.status(500).json({ error: error.message || 'Internal server error' });
    }
};

// ── POST /resume-evaluation ───────────────────────────────────────────────────
exports.resumeEvaluation = async (req, res) => {
    try {
        const { query, userid, userId } = req.body;
        const id = userid || userId;

        if (!id) {
            return res.status(400).json({ error: 'userid is required in the request body' });
        }

        const userDoc = await latestResumeQuery(id);

        if (!userDoc) {
            return res.status(404).json({ error: `No document found for userid: ${id}` });
        }

        const resumeText = userDoc.text;
        const data = await sendChatQuery(query || resumeText, query ? resumeText : null);

        // ── Full diagnostic log — remove once stable ──────────────
        console.log('[resumeEvaluation] Full Ollama response:', JSON.stringify(data, null, 2));
        // ─────────────────────────────────────────────────────────

        // Surface API-level errors (rate limits, invalid key, quota exceeded, etc.)
        if (data?.error || data?.object === 'error' || (data?.message && !data?.choices)) {
            const errObj = data.error || data;
            console.error('Ollama API error:', JSON.stringify(errObj));
            return res.status(502).json({ error: `AI service error: ${errObj.message || JSON.stringify(errObj)}` });
        }

        const rawContent = data?.choices?.[0]?.message?.content || '';

        if (!rawContent) {
            console.error('Empty response from model. Full API response:', JSON.stringify(data));
            return res.status(500).json({ error: 'Model returned an empty response. Please try again.' });
        }

        const cleaned = rawContent
            .replace(/^```(?:json)?\s*/i, '')
            .replace(/```\s*$/, '')
            .trim();

        let evaluation;
        try {
            evaluation = JSON.parse(cleaned);
        } catch (parseError) {
            // Attempt to extract the first JSON object block as a fallback
            const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                try {
                    evaluation = JSON.parse(jsonMatch[0]);
                } catch (_) {
                    // fall through to error
                }
            }

            if (!evaluation) {
                console.error('Failed to parse model response as JSON.');
                console.error('Raw content from model (FULL):', rawContent);
                return res.status(500).json({ 
                    error: 'Model returned an invalid response format. Please try again.',
                    raw: rawContent,
                    fullData: data 
                });
            }
        }

        const overall = overallScore(evaluation);
        if (overall != null) evaluation.overall_score = overall;

        const user = await User.findOne({ userId: id });
        if (user) {
            user.atsCheckCount = (user.atsCheckCount || 0) + 1;
            user.lastAtsScore = overall;
            await user.save();
            evaluation.atsCheckCount = user.atsCheckCount;
        }

        res.json(evaluation);
    } catch (error) {
        console.error('Error handling /chat:', error);
        res.status(500).json({ error: error.message || 'Internal server error' });
    }
};
