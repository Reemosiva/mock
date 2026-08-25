require('dotenv').config();

async function sendChatQuery(query) {
    const apiKey = process.env.MISTRAL_API_KEY;
    // You may need to adjust the endpoint and body structure depending on the specific Mistral API you are using
    const endpoint = 'https://api.mistral.ai/v1/chat/completions'; 
    
    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'mistral-small-latest', 
                temperature: 0,
                messages: [
                    { role: 'system', content: 'Always answer in one sentence.' },
                    { role: 'user', content: query }
                ]
            })
        });

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error in chat request:', error);
        throw error;
    }
}

module.exports = { sendChatQuery };
