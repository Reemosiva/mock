const express = require('express');
const multer = require('multer');
const path = require('path');
const { processFile } = require('./index');
const { sendChatQuery } = require('./chat');
const { connectToDatabase, Document } = require('./data');

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

// Set up multer for file uploads
const upload = multer({ dest: 'uploads/' });

// POST endpoint to handle file upload and text extraction
app.post('/chat', upload.single('file'), async (req, res) => {
    try {
        const { userId } = req.body;
        const file = req.file;

        if (!userId) {
            return res.status(400).json({ error: 'userId is required in the request body' });
        }

        if (!file) {
            return res.status(400).json({ error: 'file is required in the request' });
        }

        // Process the file using the function from index.js
        const extractedText = await processFile(file.path, file.originalname);

        if (extractedText === null) {
            return res.status(500).json({ success: false, error: 'Failed to extract text from file or unsupported file type' });
        }

        // Save to database
        const newDocument = new Document({
            userid: parseInt(userId, 10),
            filename: file.originalname,
            filetype: file.mimetype,
            text: extractedText
        });
        await newDocument.save();

        // Send the JSON response indicating success without including the full text
        res.json({
            success: true,
            message: 'Document uploaded successfully'
            /* documentId: newDocument._id*/
        });
    } catch (error) {
        console.error('Error handling upload:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST endpoint for chat completion
app.post('/resume-evaluation', async (req, res) => {
    try {
        const { query, userid } = req.body;

        if (!userid) {
            return res.status(400).json({ error: 'userid is required in the request body' });
        }

        // Fetch the user's most recent document from the database
        const userDoc = await Document.findOne(
            { userid: parseInt(userid, 10) },
            {},
            { sort: { createdAt: -1 } }
        );

        if (!userDoc) {
            return res.status(404).json({ error: `No document found for userid: ${userid}` });
        }

        const resumeText = userDoc.text;

        // If a query is provided, use resume as context + query as the question
        // Otherwise, send the resume directly for full evaluation
        const data = await sendChatQuery(query || resumeText, query ? resumeText : null);
        const rawContent = data?.choices?.[0]?.message?.content || '';

        // Strip markdown code fences (```json ... ``` or ``` ... ```) if present
        const cleaned = rawContent
            .replace(/^```(?:json)?\s*/i, '')
            .replace(/```\s*$/, '')
            .trim();

        let evaluation;
        try {
            evaluation = JSON.parse(cleaned);
        } catch (parseError) {
            console.error('Failed to parse model response as JSON:', cleaned);
            return res.status(500).json({ error: 'Model returned an invalid response format. Please try again.' });
        }

        res.json(evaluation);
    } catch (error) {
        console.error('Error handling /chat:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Connect to the database before starting the server
connectToDatabase().then(() => {
    app.listen(port, () => {
        console.log(`Server listening on port ${port}`);
    });
});
