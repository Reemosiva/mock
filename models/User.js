const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    userId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    otp: { type: String },
    otpExpiry: { type: Date },
    // Profile fields
    dob: { type: String, default: '' },
    course: { type: String, default: '' },
    // Activity stats
    atsCheckCount: { type: Number, default: 0 },
    lastAtsScore: { type: Number, default: null },
    chatSessionCount: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema, 'users');
