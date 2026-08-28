require('dotenv').config();
const mongoose = require('mongoose');

async function connectToDatabase() {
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

module.exports = connectToDatabase;
