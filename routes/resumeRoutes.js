const express = require('express');
const multer = require('multer');
const router = express.Router();
const resumeController = require('../controllers/resumeController');

// Set up multer for file uploads
const upload = multer({ dest: 'uploads/' });

router.post('/upload-resume', upload.single('file'), resumeController.uploadResume);
router.post('/resume-evaluation', resumeController.resumeEvaluation);

module.exports = router;
