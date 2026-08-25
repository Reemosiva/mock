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
app.post('/resume-upload', upload.single('file'), async (req, res) => {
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
app.post('/chat', async (req, res) => {
    try {
        const { query } = req.body;
        if (!query) {
            return res.status(400).json({ error: 'query is required in the request body' });
        }

        const data = await sendChatQuery(query);
        res.json(data);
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
