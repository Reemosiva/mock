const { sendChatQuery } = require('./utils/chatService');
require('dotenv').config();

async function test() {
    try {
        const result = await sendChatQuery('Evaluate this resume', 'John Doe\nSoftware Engineer\nSkills: JavaScript, Node.js\nExperience: 1 year at XYZ Corp.');
        console.log(JSON.stringify(result, null, 2));
    } catch (e) {
        console.error('Error:', e);
    }
}
test();
