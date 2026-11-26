const express = require('express');
const multer = require('multer');
const router = express.Router();
const resumeController = require('../controllers/resumeController');
const chatSessionController = require('../controllers/chatSessionController');

// Set up multer for file uploads
const upload = multer({ dest: 'uploads/' });

router.post('/upload-resume', upload.single('file'), resumeController.uploadResume);
router.post('/resume-evaluation', resumeController.resumeEvaluation);
router.get('/resume/:userId', resumeController.getResume);
router.get('/download-resume/:userId', resumeController.downloadResume);

// Creates a LiveKit room pre-loaded with the user's resume and dispatches the agent
router.post('/chat-session', chatSessionController.createChatSession);

module.exports = router;

