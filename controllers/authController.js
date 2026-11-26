const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const User = require('../models/User');
const { sendOtpEmail } = require('../utils/emailService');

exports.signup = async (req, res) => {
    try {
        const { name, email, password, confirmPassword } = req.body;
            
        if (!name || !email || !password || !confirmPassword) {
            return res.status(400).json({ error: 'All fields are required' });
        }
        
        if (password !== confirmPassword) {
            return res.status(400).json({ error: 'Passwords do not match' });
        }
        
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: 'Email already exists' });
        }
        
        // Generate a standard production-ready UUIDv4
        const userId = uuidv4();
        
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const newUser = new User({
            userId,
            name,
            email,
            password: hashedPassword
        });
        
        await newUser.save();
        res.json({ message: 'Registered successfully' });
    } catch (error) {
        console.error('Error in signup:', error);
        res.status(500).json({ error: error.message || 'Internal server error' });
    }
};

exports.signin = async (req, res) => {
    try {
        const { email, password } = req.body;
        
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }
        
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ error: 'No account found with this email, please register.' });
        }
        
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }
        
        res.json({ message: 'Login successful', userId: user.userId, name: user.name });
    } catch (error) {
        console.error('Error in signin:', error);
        res.status(500).json({ error: error.message || 'Internal server error' });
    }
};

exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        
        if (!email) {
            return res.status(400).json({ error: 'Email is required' });
        }
        
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ error: 'Email not found' });
        }
        
        // Generate a 6-digit OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        
        user.otp = otp;
        user.otpExpiry = Date.now() + 10 * 60 * 1000; // OTP valid for 10 minutes
        await user.save();

        // Send OTP email via Resend
        await sendOtpEmail({ toEmail: user.email, name: user.name, otp });
        
        res.json({ message: 'OTP sent successfully' });
    } catch (error) {
        console.error('Error in forgot-password:', error);
        res.status(500).json({ error: error.message || 'Internal server error' });
    }
};

exports.verifyOtp = async (req, res) => {
    try {
        const { email, otp } = req.body;
        
        if (!email || !otp) {
            return res.status(400).json({ error: 'Email and OTP are required' });
        }
        
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ error: 'Email not found' });
        }
        
        if (user.otp !== otp || user.otpExpiry < Date.now()) {
            return res.status(400).json({ error: 'Invalid or expired OTP' });
        }
        
        res.json({ message: 'OTP verified successfully' });
    } catch (error) {
        console.error('Error in verify-otp:', error);
        res.status(500).json({ error: error.message || 'Internal server error' });
    }
};

exports.resetPassword = async (req, res) => {
    try {
        const { email, newPassword, confirmNewPassword } = req.body;
        
        if (!email || !newPassword || !confirmNewPassword) {
            return res.status(400).json({ error: 'Email, new password, and confirm new password are required' });
        }
        
        if (newPassword !== confirmNewPassword) {
            return res.status(400).json({ error: 'Passwords do not match' });
        }
        
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ error: 'Password not updated, please try again' });
        }
        
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;
        user.otp = undefined; // Clear OTP after successful reset
        user.otpExpiry = undefined;
        
        await user.save();
        
        res.json({ message: 'Password updated successfully' });
    } catch (error) {
        console.error('Error in reset-password:', error);
        res.status(500).json({ error: error.message || 'Password not updated, please try again' });
    }
};

exports.getProfile = async (req, res) => {
    try {
        const { userId } = req.params;
        if (!userId) {
            return res.status(400).json({ error: 'userId is required' });
        }
        const user = await User.findOne({ userId });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json({
            userId: user.userId,
            name: user.name,
            email: user.email,
            dob: user.dob || '',
            course: user.course || '',
            atsCheckCount: user.atsCheckCount || 0,
            lastAtsScore: user.lastAtsScore ?? null,
            chatSessionCount: user.chatSessionCount || 0,
            registeredAt: user.createdAt,
        });
    } catch (error) {
        console.error('Error in getProfile:', error);
        res.status(500).json({ error: error.message || 'Internal server error' });
    }
};

exports.updateProfile = async (req, res) => {
    try {
        const { userId } = req.params;
        if (!userId) {
            return res.status(400).json({ error: 'userId is required' });
        }
        const { name, dob, course } = req.body;
        const user = await User.findOne({ userId });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        if (name !== undefined) user.name = name;
        if (dob !== undefined) user.dob = dob;
        if (course !== undefined) user.course = course;
        await user.save();
        res.json({ message: 'Profile updated successfully', name: user.name, dob: user.dob, course: user.course });
    } catch (error) {
        console.error('Error in updateProfile:', error);
        res.status(500).json({ error: error.message || 'Internal server error' });
    }
};

