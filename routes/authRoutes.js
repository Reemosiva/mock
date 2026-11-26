const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

router.post('/signup', authController.signup);
router.post('/signin', authController.signin);
router.post('/forgot-password', authController.forgotPassword);
router.post('/verify-otp', authController.verifyOtp);
router.put('/reset-password', authController.resetPassword);
router.get('/profile/:userId', authController.getProfile);
router.put('/profile/:userId', authController.updateProfile);

module.exports = router;

