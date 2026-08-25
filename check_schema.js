require('dotenv').config();
const { MongoClient } = require('mongodb');

async function checkSchema() {
    const uri = process.env.MONGODB_API_KEY || process.env.MONGODB_URI;
    const client = new MongoClient(uri);

    try {
        await client.connect();
        const db = client.db('mock');
        const collections = await db.listCollections({ name: 'resume' }).toArray();
        
        if (collections.length > 0) {
            console.log(JSON.stringify(collections[0].options, null, 2));
        } else {
            console.log('Collection "resume" not found in "mock" database.');
        }
    } catch (e) {
        console.error(e);
    } finally {
        await client.close();
    }
}

checkSchema();
