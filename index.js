const fs = require('fs');
const path = require('path');
const pdf = require('pdf-parse');
const mammoth = require('mammoth');

// 1. Function for finding file type
function getFileType(filePath) {
    return path.extname(filePath).toLowerCase();
}

// 2. Function for extracting text from PDF
async function extractTextFromPDF(filePath) {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdf(dataBuffer);
    return data.text;
}

// 3. Function for extracting text from DOCX
async function extractTextFromDOCX(filePath) {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
}

// 4. Function for extracting text from TXT
function extractTextFromTXT(filePath) {
    return fs.readFileSync(filePath, 'utf8');
}

// Main function to extract text based on file type and write to output
async function processFile(inputFilePath, originalFilename = null) {
    try {
        if (!fs.existsSync(inputFilePath)) {
            console.error(`File not found: ${inputFilePath}`);
            return null;
        }

        const fileType = getFileType(originalFilename || inputFilePath);
        let extractedText = '';

        switch (fileType) {
            case '.pdf':
                extractedText = await extractTextFromPDF(inputFilePath);
                break;
            case '.docx':
                extractedText = await extractTextFromDOCX(inputFilePath);
                break;
            case '.txt':
                extractedText = extractTextFromTXT(inputFilePath);
                break;
            default:
                console.error(`Unsupported file type: ${fileType}`);
                return null;
        }

        return extractedText;
    } catch (error) {
        console.error('Error extracting text:', error);
        return null;
    }
}

// Export functions if needed, or uncomment the line below to test
// processFileAndWriteOutput('sample.pdf');

module.exports = {
    getFileType,
    extractTextFromPDF,
    extractTextFromDOCX,
    extractTextFromTXT,
    processFile
};
