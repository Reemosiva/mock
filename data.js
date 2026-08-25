require('dotenv').config();
const mongoose = require('mongoose');

async function connectToDatabase() {
    // Usually, MongoDB connection strings are stored in MONGODB_URI.
    // Make sure your .env file has a MONGODB_API_KEY or MONGODB_URI.
    const uri = process.env.MONGODB_API_KEY || process.env.MONGODB_URI;

    if (!uri) {
        console.error('MongoDB connection URI not found in environment variables.');
        return;
    }

    try {
        await mongoose.connect(uri, {
            autoSelectFamily: false, // Helps fix TLS/SSL internal errors with Node.js 18+ and MongoDB Atlas
            dbName: 'mock' // Use the 'mock' database
        });
        console.log('Successfully connected to MongoDB.');
    } catch (error) {
        console.error('Error connecting to MongoDB:', error);
        throw error;
    }
}

const documentSchema = new mongoose.Schema({
    userid: { type: mongoose.Schema.Types.Int32, required: true },
    filename: { type: String, required: true },
    filetype: { type: String, required: true },
    text: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
});

const Document = mongoose.model('Document', documentSchema, 'resume');

module.exports = { connectToDatabase, Document };
