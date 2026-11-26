const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
    userid: { type: String, required: true },
    filename: { type: String, required: true },
    filetype: { type: String, required: true },
    text: { type: String, required: true },
    filepath: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Document', documentSchema, 'resume');

